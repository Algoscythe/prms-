# Tazama Backend

A Node/Express API that sits between the React frontend and Supabase. The frontend can
(and does, in the version I gave you earlier) talk to Supabase directly for simple CRUD —
this backend exists for the things that genuinely need server-side logic:

- **Authoritative risk scoring** — server recomputes the composite score/level rather
  than trusting whatever a client sends.
- **One-click insurance PDF reports** (Module 6) — `GET /api/reports/incidents/:id/pdf`
  streams a PDF with the incident timeline, mitigation actions, and embedded photo evidence.
- **KPI analytics** (Chapter 3.9) — Mean Time to Resolve, 6-month risk recurrence rate,
  and documentation completeness, computed from cross-row aggregation that's awkward to
  do safely from the browser. This fills the gap flagged in the frontend's README.
- **Server-side file upload** — an alternative to uploading straight from the browser,
  useful if you want virus scanning, resizing, etc. in front of Supabase Storage later.

It uses the Supabase **service role key**, which bypasses Row Level Security — so every
route manually re-checks that the caller owns/manages the property before returning data
(see `src/middleware/auth.js`). Never expose the service role key to a browser.

## Setup

```bash
cp .env.example .env
# fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from
# Project Settings -> API in your Supabase dashboard
npm install
npm run dev   # http://localhost:8787
```

Requires the same `supabase/schema.sql` from the frontend project to already be applied.

## Auth model

There's no separate login here — this API trusts Supabase Auth. The frontend signs users
in via `supabase.auth.signInWithPassword(...)`, then sends the resulting
`session.access_token` as a bearer token on every request:

```js
const { data: { session } } = await supabase.auth.getSession();
await fetch("http://localhost:8787/api/properties", {
  headers: { Authorization: `Bearer ${session.access_token}` },
});
```

`requireAuth` verifies that token against Supabase and loads the caller's `profiles` row
(for their role). `requireProperty` then checks the caller is the property's owner,
manager, or an admin before letting a route touch it.

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | No auth. Liveness check. |
| GET | `/api/properties` | List properties you own/manage (or all, if admin). |
| POST | `/api/properties` | Register a property. |
| GET/PATCH/DELETE | `/api/properties/:propertyId` | |
| GET | `/api/properties/:propertyId/assessments` | Assessment history. |
| POST | `/api/properties/:propertyId/assessments` | Submit a risk assessment (5 category scores 0–100). |
| GET | `/api/properties/:propertyId/incidents` | List incidents, with evidence. |
| POST | `/api/properties/:propertyId/incidents` | `multipart/form-data` with fields `incident_type`, `severity`, `location_detail`, `description`, and optional `photo` file. |
| PATCH | `/api/properties/:propertyId/incidents/:incidentId` | Advance `status` through Reported → Assigned → In Progress → Resolved. |
| POST | `/api/properties/:propertyId/incidents/:incidentId/tasks` | Add a mitigation task. |
| GET | `/api/alerts` | Alerts for your properties. |
| PATCH | `/api/alerts/:alertId/read` | Mark an alert read. |
| GET | `/api/reports/incidents/:incidentId/pdf` | Download the insurance-claim PDF. |
| GET | `/api/analytics/kpis?propertyId=&windowMonths=` | MTTR, recurrence rate, doc completeness. |

## Deploying

Any Node host works (Render, Fly.io, Railway, a small VPS). Set the same three env vars
there, point `CORS_ORIGINS` at your deployed frontend's URL, and point the frontend's
API calls at the deployed backend URL instead of `localhost:8787`.
