# Target75 🎓

> **Your intelligent attendance guardian.** Never fall below 75% again.

Target75 is a production-grade attendance tracking platform that scrapes the Vignan ITS portal nightly, stores daily snapshots in Supabase, and serves students a beautiful animated dashboard showing their exact attendance status with actionable insights.

---

## 📁 Project Structure

```
Target75/
├── app/                        # Next.js App Router pages
│   ├── layout.tsx              # Root layout (metadata, fonts)
│   ├── page.tsx                # Login page (HT No. entry)
│   ├── globals.css             # Tailwind base styles
│   └── dashboard/[htNo]/
│       └── page.tsx            # Student dashboard (server component)
├── components/
│   ├── DashboardClient.tsx     # Main dashboard shell (client)
│   ├── ProgressRing.tsx        # Animated circular progress ring (Framer Motion)
│   ├── InsightsCards.tsx       # Actionable insight cards
│   └── SubjectGrid.tsx         # Subject-wise attendance breakdown
├── lib/
│   ├── supabase.ts             # Supabase client + type definitions
│   └── mockData.ts             # Mock data for development
├── sync_engine/                # Python nightly scraper
│   ├── scraper.py              # Playwright scraper + Supabase upsert
│   ├── alert_system.py         # Threshold alerting (Twilio WhatsApp)
│   └── requirements.txt        # Python dependencies
├── .github/
│   └── workflows/
│       └── nightly_sync.yml    # GitHub Actions cron job (8 PM IST)
├── .env.example                # Environment variable template
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- Python 3.12+
- A [Supabase](https://supabase.com) project

### 1. Clone & Install

```bash
git clone https://github.com/aasheerwad008-create/Target75.git
cd Target75
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
# Fill in your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### 3. Run the Development Server

```bash
npm run dev
# Open http://localhost:3000
```

### 4. Set Up the Supabase Database

Run the following SQL in your Supabase SQL editor:

```sql
-- Daily attendance snapshots
CREATE TABLE attendance_snapshots (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ht_no            TEXT NOT NULL,
  student_name     TEXT,
  overall_percentage NUMERIC(5,2) NOT NULL,
  overall_attended INTEGER NOT NULL,
  overall_total    INTEGER NOT NULL,
  safe_to_miss     INTEGER,
  need_to_attend   INTEGER,
  status           TEXT CHECK (status IN ('safe', 'warning', 'danger')),
  snapshot_date    DATE NOT NULL,
  synced_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (ht_no, snapshot_date)
);

-- Per-subject breakdown
CREATE TABLE subject_attendance (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ht_no            TEXT NOT NULL,
  subject_code     TEXT NOT NULL,
  subject_name     TEXT,
  total_classes    INTEGER NOT NULL,
  attended_classes INTEGER NOT NULL,
  percentage       NUMERIC(5,2) NOT NULL,
  snapshot_date    DATE NOT NULL,
  synced_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (ht_no, subject_code, snapshot_date)
);

-- Enable Row Level Security (students can only read their own data)
ALTER TABLE attendance_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE subject_attendance ENABLE ROW LEVEL SECURITY;
```

---

## 🐍 Python Sync Engine

### Install & Run Locally

```bash
cd sync_engine
pip install -r requirements.txt
python -m playwright install chromium

# Create a .env file with portal and Supabase credentials
cp ../.env.example .env

python scraper.py
```

### GitHub Actions Cron (Automated)

The scraper runs automatically every night at **8:00 PM IST** via `.github/workflows/nightly_sync.yml`.

Add these secrets to your GitHub repository (`Settings → Secrets → Actions`):

| Secret | Description |
|---|---|
| `PORTAL_USERNAME` | Vignan ITS faculty login username |
| `PORTAL_PASSWORD` | Vignan ITS faculty login password |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service role key (server-side only) |

---

## 🎨 Dashboard Features

| Feature | Description |
|---|---|
| 🔵 **Login Screen** | Minimalist HT No. entry with validation |
| 🟣 **Progress Ring** | Animated circular ring with Framer Motion fill animation |
| 🟢 **Safe Zone** | "You can miss N more classes" |
| 🔴 **Danger Zone** | "Attend the next N consecutive classes" |
| 📊 **Subject Breakdown** | Horizontal bars per subject with per-subject insights |
| 🎯 **Stretch Goal** | Classes needed to reach 90% |
| 🔔 **Alert System** | Twilio WhatsApp alerts on threshold crossings |

---

## 🔒 Security

- Faculty credentials are stored as **encrypted GitHub Actions secrets** — never in source code.
- The scraper is **read-only** — it has zero capability to submit or alter data on the official portal.
- The frontend uses the **anon Supabase key** governed by Row Level Security policies.
- The service role key is **never exposed** to the browser.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 |
| Animations | Framer Motion |
| Icons | Lucide React |
| Database | Supabase (PostgreSQL) |
| Scraper | Python + Playwright |
| Alerts | Twilio WhatsApp (skeleton) / Resend Email (stub) |
| CI/CD | GitHub Actions |
| Hosting | Vercel (frontend) |

---

## 📜 License

MIT © Target75 Contributors