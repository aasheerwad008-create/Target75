"""
sync_engine/scraper.py

Nightly Playwright scraper for the Vignan ITS Attendance portal.
Designed to run inside GitHub Actions as a cron job (see .github/workflows/nightly_sync.yml).

Architecture:
  1. Log into vignanits.ac.in/Attendance/ using faculty credentials stored in env vars.
  2. Navigate to the attendance data table and extract all student records.
  3. Calculate 75% and 90% insights (safe_to_miss, need_to_attend).
  4. Upsert a daily snapshot into Supabase (table: attendance_snapshots + subject_attendance).
  5. Trigger alert_system.py after the upsert to fire WhatsApp/email alerts if needed.

NOTE: This script is READ-ONLY. It never submits or alters data on the official portal.
"""

import asyncio
import json
import logging
import os
import sys
from datetime import date, datetime, timezone
from typing import Any

from dotenv import load_dotenv
from playwright.async_api import async_playwright, Page, TimeoutError as PWTimeoutError
from supabase import create_client, Client

# ─── Configuration ───────────────────────────────────────────────────────────

load_dotenv()  # Load .env / .env.local for local dev; GitHub Actions uses repo secrets

PORTAL_URL: str = "https://vignanits.ac.in/Attendance/"
PORTAL_USERNAME: str = os.environ["PORTAL_USERNAME"]
PORTAL_PASSWORD: str = os.environ["PORTAL_PASSWORD"]
SUPABASE_URL: str = os.environ["SUPABASE_URL"]
SUPABASE_SERVICE_KEY: str = os.environ["SUPABASE_SERVICE_KEY"]  # NEVER expose this in the frontend

TARGET_PERCENTAGE: float = 0.75
STRETCH_TARGET: float = 0.90

MAX_RETRIES: int = 3
RETRY_BACKOFF_BASE: float = 5.0  # seconds

# ─── Logging ─────────────────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
log = logging.getLogger(__name__)

# ─── Supabase client (service role – server-side only) ───────────────────────

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)


# ─── Insights calculator ─────────────────────────────────────────────────────

def calculate_insights(
    total: int, attended: int, target: float = TARGET_PERCENTAGE
) -> dict[str, Any]:
    """
    Returns safe_to_miss / need_to_attend and status for a given target %.

    Formulae:
      Safe:   safe_to_miss  = floor(attended / target) - total
      Danger: need_to_attend = ceil((target * total - attended) / (1 - target))
    """
    if total <= 0:
        return {"safe_to_miss": None, "need_to_attend": None, "status": "unknown"}

    pct = attended / total

    if pct >= target:
        safe_miss = max(0, int(attended / target) - total)
        status = "safe" if pct >= 0.80 else "warning"
        return {"safe_to_miss": safe_miss, "need_to_attend": None, "status": status}
    else:
        numerator = target * total - attended
        needed = int(numerator / (1 - target))
        # Round up if remainder
        if numerator % (1 - target) != 0:
            needed += 1
        return {"safe_to_miss": None, "need_to_attend": max(0, needed), "status": "danger"}


# ─── Playwright scraper ───────────────────────────────────────────────────────

async def login(page: Page) -> None:
    """Logs into the Vignan attendance portal."""
    log.info("Navigating to %s", PORTAL_URL)
    await page.goto(PORTAL_URL, wait_until="domcontentloaded", timeout=30_000)

    # These selectors must match the actual HTML of vignanits.ac.in/Attendance/
    # Inspect the page and update them if they change after a portal redesign.
    await page.fill('input[name="username"], #txtUsername, #username', PORTAL_USERNAME)
    await page.fill('input[name="password"], #txtPassword, #password', PORTAL_PASSWORD)

    async with page.expect_navigation(wait_until="networkidle", timeout=20_000):
        await page.click('button[type="submit"], input[type="submit"], #btnLogin')

    log.info("Logged in successfully")


async def navigate_to_attendance(page: Page) -> None:
    """Navigates to the full attendance table after login."""
    # Update this selector / URL based on actual portal navigation flow
    await page.wait_for_selector("table", timeout=15_000)
    log.info("Attendance table found")


async def extract_attendance_table(page: Page) -> list[dict[str, Any]]:
    """
    Parses the attendance HTML table into a list of records.

    Expected table columns (0-indexed):
      0 – S.No
      1 – HT No.
      2 – Student Name
      3 – Subject Code
      4 – Subject Name
      5 – Total Classes
      6 – Attended Classes
      7 – Percentage

    Update the column indices if the portal's table structure differs.
    """
    rows = await page.query_selector_all("table tbody tr")
    records: list[dict[str, Any]] = []

    for row in rows:
        cols = await row.query_selector_all("td")
        if len(cols) < 8:
            continue  # Skip malformed or header rows

        try:
            ht_no = (await cols[1].inner_text()).strip().upper()
            student_name = (await cols[2].inner_text()).strip()
            subject_code = (await cols[3].inner_text()).strip()
            subject_name = (await cols[4].inner_text()).strip()
            total = int((await cols[5].inner_text()).strip())
            attended = int((await cols[6].inner_text()).strip())
            # Some portals embed % symbol; strip it safely
            pct_text = (await cols[7].inner_text()).strip().replace("%", "")
            percentage = round(float(pct_text), 1)
        except (ValueError, IndexError) as exc:
            log.warning("Skipping malformed row: %s", exc)
            continue

        records.append(
            {
                "ht_no": ht_no,
                "student_name": student_name,
                "subject_code": subject_code,
                "subject_name": subject_name,
                "total_classes": total,
                "attended_classes": attended,
                "percentage": percentage,
            }
        )

    log.info("Extracted %d subject-level records", len(records))
    return records


# ─── Data aggregation ─────────────────────────────────────────────────────────

def aggregate_by_student(
    records: list[dict[str, Any]],
) -> dict[str, dict[str, Any]]:
    """
    Groups subject-level records by HT number and computes overall stats + insights.

    Returns a dict keyed by HT No., each value containing:
      - student_name, overall stats, status, insights, subjects[]
    """
    students: dict[str, dict[str, Any]] = {}

    for r in records:
        ht = r["ht_no"]
        if ht not in students:
            students[ht] = {
                "ht_no": ht,
                "student_name": r["student_name"],
                "overall_total": 0,
                "overall_attended": 0,
                "subjects": [],
            }
        students[ht]["overall_total"] += r["total_classes"]
        students[ht]["overall_attended"] += r["attended_classes"]
        students[ht]["subjects"].append(r)

    today = date.today().isoformat()
    synced_at = datetime.now(timezone.utc).isoformat()

    for ht, student in students.items():
        insights = calculate_insights(
            student["overall_total"], student["overall_attended"]
        )
        pct = round(
            student["overall_attended"] / student["overall_total"] * 100, 1
        )
        student.update(
            {
                "overall_percentage": pct,
                "snapshot_date": today,
                "synced_at": synced_at,
                **insights,
            }
        )

    return students


# ─── Supabase upsert ──────────────────────────────────────────────────────────

def push_to_supabase(students: dict[str, dict[str, Any]]) -> None:
    """
    Upserts today's attendance snapshots and subject records into Supabase.

    Tables:
      - attendance_snapshots (ht_no, snapshot_date) as unique key
      - subject_attendance   (ht_no, subject_code, snapshot_date) as unique key
    """
    today = date.today().isoformat()
    snapshots = []
    subject_rows = []

    for student in students.values():
        snapshots.append(
            {
                "ht_no": student["ht_no"],
                "student_name": student["student_name"],
                "overall_percentage": student["overall_percentage"],
                "overall_attended": student["overall_attended"],
                "overall_total": student["overall_total"],
                "safe_to_miss": student.get("safe_to_miss"),
                "need_to_attend": student.get("need_to_attend"),
                "status": student["status"],
                "snapshot_date": today,
                "synced_at": student["synced_at"],
            }
        )
        for subj in student["subjects"]:
            subject_rows.append(
                {
                    "ht_no": student["ht_no"],
                    "subject_code": subj["subject_code"],
                    "subject_name": subj["subject_name"],
                    "total_classes": subj["total_classes"],
                    "attended_classes": subj["attended_classes"],
                    "percentage": subj["percentage"],
                    "snapshot_date": today,
                    "synced_at": student["synced_at"],
                }
            )

    log.info("Upserting %d snapshot rows…", len(snapshots))
    supabase.table("attendance_snapshots").upsert(
        snapshots, on_conflict="ht_no,snapshot_date"
    ).execute()

    log.info("Upserting %d subject rows…", len(subject_rows))
    supabase.table("subject_attendance").upsert(
        subject_rows, on_conflict="ht_no,subject_code,snapshot_date"
    ).execute()

    log.info("Supabase upsert complete ✓")


# ─── Main scrape flow with retry ─────────────────────────────────────────────

async def scrape_with_retry() -> list[dict[str, Any]]:
    """Runs the scraping flow with exponential-backoff retries."""
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            async with async_playwright() as pw:
                browser = await pw.chromium.launch(
                    headless=True,
                    args=["--no-sandbox", "--disable-setuid-sandbox"],  # Required in CI
                )
                page = await browser.new_page(
                    user_agent=(
                        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                        "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
                    )
                )
                await login(page)
                await navigate_to_attendance(page)
                records = await extract_attendance_table(page)
                await browser.close()
                return records
        except PWTimeoutError as exc:
            log.warning("Attempt %d/%d timed out: %s", attempt, MAX_RETRIES, exc)
        except Exception as exc:  # noqa: BLE001
            log.error("Attempt %d/%d failed: %s", attempt, MAX_RETRIES, exc)

        if attempt < MAX_RETRIES:
            backoff = RETRY_BACKOFF_BASE * (2 ** (attempt - 1))
            log.info("Retrying in %.0fs…", backoff)
            await asyncio.sleep(backoff)

    log.critical("All %d attempts failed. Exiting.", MAX_RETRIES)
    sys.exit(1)


async def main() -> None:
    log.info("═══ Target75 Nightly Sync Engine starting ═══")
    records = await scrape_with_retry()

    if not records:
        log.warning("No records extracted — portal may be unavailable or table format changed.")
        sys.exit(1)

    students = aggregate_by_student(records)
    log.info("Aggregated data for %d students", len(students))

    # Pretty-print a sample record for CI log visibility
    sample = next(iter(students.values()), None)
    if sample:
        log.info("Sample record: %s", json.dumps({k: v for k, v in sample.items() if k != "subjects"}, indent=2))

    push_to_supabase(students)

    # Trigger alert system after a successful sync
    from alert_system import run_alert_checks  # noqa: PLC0415 (late import intentional)
    await run_alert_checks(students)

    log.info("═══ Sync complete ✓ ═══")


if __name__ == "__main__":
    asyncio.run(main())
