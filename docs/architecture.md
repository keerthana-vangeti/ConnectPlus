# Architecture — Connect+

## Overview

Connect+ separates client presentation, sensitive business rules, and relational data integrity into clean layers:

```mermaid
flowchart LR
    Client["React + Vite Frontend (or Teammates' Motion Site)"] -->|"REST /api/v1 + Bearer JWT"| API["Express API (backend/)"]
    Client -.->|"Realtime WebSocket (Supabase mode)"| SupaRT["Supabase Realtime"]
    Client -.->|"Direct Auth Session (Supabase mode)"| SupaAuth["Supabase Auth (JWT)"]
    API -->|"Service Role / Verified Queries"| SupaDB["Supabase PostgreSQL + RLS"]
    API -->|"Fallback when no .env keys"| DemoStore["Local JSON Demo Store (backend/data/store.json)"]
    API -->|"OAuth / .ics export"| Cal["Calendar Service (Google OAuth + ICS)"]
    API -->|"Server-side Summarizer"| AI["AI Feedback Summarizer"]
```

## Request Flow

`Route -> Middleware (Auth + Role + Validation) -> Controller -> Service -> Repository (Supabase or Demo Store)`

## Why Express Exists Alongside Supabase

1. **College Email Domain Verification & RBAC** — Public signups can *never* pass `role: 'organizer'` or `'admin'`. Role defaults to `student` in both Express middleware and a PostgreSQL trigger.
2. **Atomic Concurrency & Matching Logic** — `join_group_atomic` and `auto_match_solo_squad` run inside database transactions (`SELECT ... FOR UPDATE`) to prevent overbooking when two students claim the last seat simultaneously.
3. **Secret Isolation** — Google OAuth refresh tokens (AES-256-GCM encrypted at rest), Supabase `service_role` keys, and AI API keys stay strictly server-side in `backend/.env`.
4. **Stable `/api/v1` Contract** — Allows frontend teammates building separately in Motion sites to consume a predictable JSON contract without coupling to raw table schemas.

## Security Boundaries

| Surface | Protection |
|---|---|
| Public Signup | Role forced to `student` server-side & via DB trigger |
| Group Chat (`messages`) | Express membership check + PostgreSQL RLS restricting SELECT/INSERT to active `group_members` |
| Event Check-In | Organizer ownership check (`events.organizer_id = req.user.id`) + RLS |
| Group Capacity | Atomic transaction locking `groups` row + `UNIQUE(group_id, user_id)` |
| Calendar Tokens | Encrypted server-side in `calendar_connections`, never serialized in API responses |
| Direct Messages | Intentionally excluded (event-scoped group chat only for student safety) |
| Attendance States | Explicit states (`will_attend`, `running_late`, `unable_to_attend`, `unsure`, `not_set`) separated from `checked_in_at` so unchecked-in students are never labeled "no-shows" |

## Dual-Mode Persistence

- **Demo Mode (`DATA_MODE=demo`, automatic when Supabase env vars are missing):** Uses a pre-seeded local JSON store (`backend/data/store.json`) with signed HS256 demo JWTs via `JWT_SECRET`, allowing instant end-to-end testing and hackathon demos with zero external setup.
- **Supabase Mode (`DATA_MODE=supabase`, automatic when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set):** Connects to Supabase PostgreSQL, verifies Supabase Auth JWTs, enforces RLS, and calls transactional RPC functions.
