# Tazama — Property Risk Management System

A React + Supabase front end for the Property Risk Management System described in the
project abstract: property registration, guided ISO 31000-based risk assessment,
incident reporting with photo evidence, automated alerts, and a portfolio dashboard.

## Stack

- **React 18** + **Vite** — frontend
- **React Router** — navigation
- **Tailwind CSS** — styling (custom design tokens in `tailwind.config.js`)
- **Recharts** — dashboard charts
- **Supabase** — auth, Postgres database, row-level security, storage, realtime

## 1. Create the Supabase project

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the entire contents of `supabase/schema.sql`.
   This creates all tables (`profiles`, `properties`, `risk_assessments`, `incidents`,
   `mitigation_tasks`, `evidence`, `alerts`), row-level security policies, the
   `incident-evidence` storage bucket, and triggers that:
   - auto-create a `profiles` row on signup,
   - compute the weighted composite risk score and risk level whenever an assessment is saved,
   - push the latest score onto the parent property,
   - auto-generate an alert when risk crosses High/Critical or a new incident is reported.
3. Under **Authentication → Providers**, email/password sign-up is enabled by default —
   nothing else to configure to try the app.

## 2. Configure the frontend

```bash
cp .env.example .env
# then edit .env with your project's URL and anon key
# (Project Settings -> API in the Supabase dashboard)
```

## 3. Install and run

```bash
npm install
npm run dev
```

Visit `http://localhost:5173`, create an account, and you're in. New users default to
the `owner` role in `profiles`; change `role` to `manager`, `maintenance`, or `admin`
directly in the table (or via your own admin UI) as needed — the RLS policies in
`schema.sql` already branch on it.

## Project structure

```
src/
  lib/
    supabaseClient.js     Supabase client (reads env vars)
    riskScoring.js         Shared weighted risk-scoring logic (mirrors the SQL trigger)
  context/
    AuthContext.jsx        Session + profile state, sign in/up/out
  components/
    layout/AppShell.jsx     Sidebar (desktop) / bottom tabs (mobile)
    ui/RiskGauge.jsx         Color-coded semicircle risk gauge (SVG)
    ui/RiskBadge.jsx, StatCard.jsx
    properties/               Property registration form + card
    assessment/                Risk assessment form (5 weighted categories)
    incidents/                  Incident report form (with photo upload) + status card
  pages/
    Login, Dashboard, Properties, RiskAssessment, Incidents, Alerts
supabase/
  schema.sql               Full schema, RLS policies, triggers, storage bucket
```

## Risk scoring

Five categories, each scored 0–100 by the assessor, combined with fixed weights:

| Category                  | Weight |
| -------------------------- | ------ |
| Fire Safety                 | 25%    |
| Flood Vulnerability          | 20%    |
| Structural Integrity          | 25%    |
| Security Systems               | 15%    |
| Electrical / Plumbing Condition | 15%   |

Composite score bands: **Low** < 25, **Medium** 25–49, **High** 50–74, **Critical** ≥ 75.
The bands and weights are defined once in `src/lib/riskScoring.js` and mirrored in the
`calculate_risk_level()` Postgres trigger — keep both in sync if you change them.

## What's mocked vs. real

Everything reads and writes to your actual Supabase project — there's no mock data layer.
The only things left as placeholders for you to wire up: the "Avg. response time" and
"Repeat incidents" KPI cards on the dashboard, since those need a resolved-incident time
series (MTTR) and a 6-month recurrence query you'll likely want to tune per your reporting
needs — the SQL comments in `schema.sql` show where that logic hooks in (`resolved_at` on
`incidents`).
