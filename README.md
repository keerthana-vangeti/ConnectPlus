# Connect+

> **From Discovering Events to Actually Belonging.**  
> Solving the real student gap between *discovering an event* and *actually showing up and making friends*.

## Why This Prototype Stands Out

Most event apps stop at discovery, tickets, and a generic group chat. **Connect+** focuses directly on **The Twist** (*a student wants to attend a concert alone without missing out*):

1. **Solo-to-Squad Auto-Matcher** — 3-tap Vibe Card (*Arrival Style*, *Social Energy*, *Meetup Preference*) matches solo students with compatible peers (4–6 per squad) and shows exact compatibility scores & shared interests.
2. **First Icebreaker + Meetup Pin** — No dead group chats. Every squad auto-starts with a tailored icebreaker prompt and a concrete pre-event Meetup Pin (e.g. *Main Gate Fountain · 6:30 PM · Squad Code `CP-482`*).
3. **Who's Actually Coming? Live Squad Pulse** — Explicit states (`will_attend`, `running_late`, `unable_to_attend`, `unsure`) so solo attendees know someone is waiting for them — and organizers never shame unchecked-in students as "no-shows."
4. **Same Vibe, No Names Yet** — Before registering, students see vibe breakdowns and shared-interest counts without exposing personal attendee identities.
5. **Connect+ Passport & Keep the Crew Together** — Stamped identity card with earned badges (*Solo Brave*, *Squad Starter*, *Live Regular*, *Connector*), post-event memory capsules with device photo uploads, and a 1-click nudge to attend the next matching event with the same squad.
6. **Organizer Belonging Health Dashboard** — Flags **Solo-Risk Alerts** (solo registrants without a squad), offers **1-click Auto-Match All Solo Students**, multi-session overlap warnings, organizer-only check-in, live networking games, and a server-side **AI Feedback Summarizer**.

## Repository Structure

```text
connect+/
├── frontend/        # React + Vite + React Router + Motion frontend (Student & Organizer portals)
├── backend/         # Node.js + Express REST API (/api/v1) with dual-mode store (Supabase or Demo JSON)
├── database/        # Production PostgreSQL schema (migrations/), RLS policies, RPCs, and seed.sql
└── docs/            # Architecture, API contract (for teammates), DB schema, Pitch & Jury prep
```

## Quick Start (Runs Immediately Without Supabase Keys!)

The backend runs out-of-the-box in **Demo Mode** (persisted cleanly in `backend/data/store.json`, seeded with realistic campus events including **Neon Nights Live Concert**). When you add Supabase credentials to `backend/.env`, it switches cleanly to Supabase PostgreSQL + Auth + RLS.

### 1. Start the Backend API (port `5000`)

```powershell
cd backend
npm.cmd install
npm.cmd start
```

Health check: `http://localhost:5000/api/v1/health`

### 2. Start the Frontend (port `5173`)

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open: `http://localhost:5173`

> **PowerShell tip on Windows:** If `npm` is blocked by execution policy, use `npm.cmd` (as shown above).

### Demo Accounts (Quick Switch inside Login)

| Role | Email | Story |
|---|---|---|
| **Student (Solo)** | `aarav@campus.edu` | Wants to go to **Neon Nights Live Concert** alone — test **Solo-to-Squad Matching**! |
| **Student (Connected)** | `maya@campus.edu` | Already in a squad, has checked-in events & badges on **Connect+ Passport**. |
| **Organizer** | `priya.org@campus.edu` | Owns **Neon Nights Live Concert** — inspect **Solo-Risk Alerts**, Check-In & AI Summary. |

## Environment Variables (Optional for Supabase / Google Calendar / AI)

Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env`.
Nothing is required to run the full working demo locally.

## Documentation

- [`docs/architecture.md`](docs/architecture.md) — System design, REST vs Realtime split, security boundaries
- [`docs/api-routes.md`](docs/api-routes.md) — Complete `/api/v1` contract (share directly with frontend teammates)
- [`docs/database-schema.md`](docs/database-schema.md) — All PostgreSQL tables, constraints, atomic RPCs, and RLS
- [`docs/pitch-and-features.md`](docs/pitch-and-features.md) — Problem critique, differentiators & jury Q&A script
- [`docs/progress.md`](docs/progress.md) — Build status & next steps
