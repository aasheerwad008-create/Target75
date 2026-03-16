"""
sync_engine/alert_system.py

Automated attendance alert system for Target75.
Runs after each nightly sync to detect threshold crossings and notify students.

Alert Thresholds:
  ⚠️  WARNING  – Attendance dropped from > 77% to < 75.5%
  🚨  CRITICAL – Attendance is now below 75%

Delivery Channels (currently skeleton with mock Twilio):
  - WhatsApp message via Twilio Messaging API
  - (Optional) Email via Resend — see send_email_alert() stub below

NOTE: Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM,
      and STUDENT_PHONE_MAP in your .env / GitHub Actions secrets.
"""

import asyncio
import logging
import os
from typing import Any

from dotenv import load_dotenv

load_dotenv()

# ─── Logging ─────────────────────────────────────────────────────────────────

log = logging.getLogger(__name__)

# ─── Twilio configuration (mock / skeleton) ──────────────────────────────────

TWILIO_ACCOUNT_SID: str = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN: str = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_WHATSAPP_FROM: str = os.getenv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886")

# Map of HT No. → phone number (E.164 format, e.g. "+919876543210")
# In production, store this mapping in Supabase (student_profiles table).
STUDENT_PHONE_MAP: dict[str, str] = {}

# ─── Threshold rules ─────────────────────────────────────────────────────────

WARNING_THRESHOLD: float = 75.5   # Dropped from > 77 to below this → WARNING
CRITICAL_THRESHOLD: float = 75.0  # Below this → CRITICAL


def classify_alert(pct: float, previous_pct: float | None) -> str | None:
    """
    Determines the alert level for a given student.

    Args:
        pct:          Current overall attendance percentage.
        previous_pct: Yesterday's overall percentage (None if first sync).

    Returns:
        "critical" | "warning" | None
    """
    if pct < CRITICAL_THRESHOLD:
        return "critical"
    if (
        previous_pct is not None
        and previous_pct > 77.0
        and pct < WARNING_THRESHOLD
    ):
        return "warning"
    return None


def compose_whatsapp_message(
    student_name: str,
    ht_no: str,
    pct: float,
    alert_level: str,
    need_to_attend: int | None,
    low_subjects: list[dict[str, Any]],
) -> str:
    """Formats an actionable WhatsApp alert message."""
    first_name = student_name.split()[0] if student_name else ht_no

    if alert_level == "critical":
        header = f"🚨 Hey {first_name}! Your overall attendance just dropped to *{pct}%*."
    else:
        header = f"⚠️ Hey {first_name}! Warning — your attendance is now *{pct}%*."

    lines = [header]

    if need_to_attend:
        lines.append(
            f"👉 You need to attend the next *{need_to_attend} consecutive classes* to recover."
        )

    if low_subjects:
        subjects_str = ", ".join(
            f"{s['subject_code']} ({s['percentage']}%)" for s in low_subjects
        )
        lines.append(f"📚 Low-attendance subjects: {subjects_str}")

    lines.append("📱 Check your full dashboard: https://target75.vercel.app")
    lines.append("_Target75 – Your intelligent attendance guardian_")

    return "\n\n".join(lines)


# ─── Delivery: Twilio WhatsApp ────────────────────────────────────────────────

async def send_whatsapp_alert(to_number: str, message: str) -> None:
    """
    Sends a WhatsApp message via the Twilio Messaging API.

    This is currently a SKELETON. To activate:
      1. Install: pip install twilio
      2. Uncomment the Twilio client code below.
      3. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM in .env.
    """
    log.info("📲 [Mock] Would send WhatsApp to %s:\n%s", to_number, message)

    # ── Activate Twilio (uncomment when ready) ──────────────────────────────
    # from twilio.rest import Client as TwilioClient
    # client = TwilioClient(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
    # msg = client.messages.create(
    #     body=message,
    #     from_=TWILIO_WHATSAPP_FROM,
    #     to=f"whatsapp:{to_number}",
    # )
    # log.info("Twilio message SID: %s", msg.sid)
    # ────────────────────────────────────────────────────────────────────────


async def send_email_alert(to_email: str, subject_line: str, html_body: str) -> None:
    """
    Sends an HTML email alert via Resend.

    Skeleton — install `resend` and set RESEND_API_KEY to activate.
    """
    log.info("📧 [Mock] Would send email to %s: %s", to_email, subject_line)

    # ── Activate Resend (uncomment when ready) ──────────────────────────────
    # import resend
    # resend.api_key = os.environ["RESEND_API_KEY"]
    # resend.Emails.send({
    #     "from": "Target75 <alerts@target75.com>",
    #     "to": [to_email],
    #     "subject": subject_line,
    #     "html": html_body,
    # })
    # ────────────────────────────────────────────────────────────────────────


# ─── Main alert check loop ────────────────────────────────────────────────────

async def run_alert_checks(students: dict[str, dict[str, Any]]) -> None:
    """
    Iterates over all synced students and fires alerts where thresholds are crossed.

    Args:
        students: Dict of HT No. → student data (output of scraper.aggregate_by_student).
    """
    alert_count = 0

    for ht_no, student in students.items():
        pct: float = student.get("overall_percentage", 100.0)
        previous_pct: float | None = student.get("previous_percentage")  # Optional: fetched from Supabase history
        student_name: str = student.get("student_name", ht_no)
        need_to_attend: int | None = student.get("need_to_attend")

        alert_level = classify_alert(pct, previous_pct)
        if not alert_level:
            continue

        # Find subjects below 75%
        low_subjects = [
            s for s in student.get("subjects", []) if s.get("percentage", 100) < 75.0
        ]

        message = compose_whatsapp_message(
            student_name=student_name,
            ht_no=ht_no,
            pct=pct,
            alert_level=alert_level,
            need_to_attend=need_to_attend,
            low_subjects=low_subjects,
        )

        # Look up the student's phone number (from env map or Supabase in production)
        phone = STUDENT_PHONE_MAP.get(ht_no)
        if phone:
            await send_whatsapp_alert(phone, message)
        else:
            log.warning("No phone number on record for %s — skipping WhatsApp alert", ht_no)
            log.info("Alert message that would have been sent:\n%s", message)

        alert_count += 1

    log.info("Alert checks complete. %d alert(s) triggered.", alert_count)


# ─── Standalone test runner ───────────────────────────────────────────────────

if __name__ == "__main__":
    # Quick smoke-test with mock data
    mock_students = {
        "24891A6601": {
            "student_name": "Sudeep Kumar",
            "overall_percentage": 74.8,
            "previous_percentage": 77.2,
            "need_to_attend": 4,
            "subjects": [
                {"subject_code": "DBMS", "subject_name": "Database Management Systems", "percentage": 68.0},
                {"subject_code": "OS", "subject_name": "Operating Systems", "percentage": 71.5},
            ],
        },
        "24891A6602": {
            "student_name": "Priya Sharma",
            "overall_percentage": 82.1,
            "previous_percentage": 83.0,
            "need_to_attend": None,
            "subjects": [],
        },
    }
    asyncio.run(run_alert_checks(mock_students))
