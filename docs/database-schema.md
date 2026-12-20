# Database Schema — Supabase PostgreSQL

Full SQL migration: [`database/migrations/001_initial_schema.sql`](../database/migrations/001_initial_schema.sql)  
Demo seed data: [`database/seed.sql`](../database/seed.sql)

## Core Tables (13 Original + 2 Belonging Enhancements)

| Stage | Table | Key Constraints & Purpose |
|---|---|---|
| Identity | `college_domains` | Allowed campus email domains (`UNIQUE(domain)`) |
| Identity | `profiles` | Linked to `auth.users(id)`, `role` (`student` / `organizer` / `admin`), `is_college_verified`, `interests[]`, `major`, `year` |
| Events | `events` | `organizer_id -> profiles`, category, venue, capacity, `is_twist_featured`, `is_post_event`, `next_suggested_event_id` |
| Events | `event_sessions` | Multi-session schedule per event with overlap checks |
| Registration & Attendance | `registrations` | `UNIQUE(event_id, user_id)`, `attendance_mode` (`solo` / `with_friends`), `intention`, `checked_in_at`, `checked_in_by` |
| Solo Matching | `solo_match_preferences` | 3-tap Vibe Card (`arrival_style`, `social_energy`, `meetup_pref`) per student/event |
| Groups & Chat | `groups` | Event-scoped squads with `max_capacity`, `vibe_tags[]`, `squad_code`, `meetup_spot`, `meetup_time`, `meetup_note` |
| Groups & Chat | `group_members` | `UNIQUE(group_id, user_id)` |
| Groups & Chat | `messages` | Strictly restricted to current `group_members` via Express + RLS; `is_system_icebreaker` |
| Networking | `networking_games` | Organizer icebreakers (title, instructions, timing, active flag) |
| Networking | `game_participation` | `UNIQUE(game_id, user_id)` |
| Schedule Sync | `calendar_connections` | Google OAuth encrypted refresh tokens (service-role only — RLS denies client access) |
| Identity | `user_badges` | **Connect+ Passport** stamps & badges (`UNIQUE(user_id, badge_key)`) |
| Post-Event | `feedback` | Post-event rating, `belonging_score`, comment (feeds AI summarizer) |
| Post-Event | `event_media` | Memory capsule photo URL, caption, highlight tag |

## Key PostgreSQL RPC Functions

- `join_group_atomic(p_group_id uuid, p_user_id uuid)` — Locks the `groups` row with `SELECT ... FOR UPDATE`, validates `< max_capacity`, checks event registration, and inserts into `group_members` atomically.
- `handle_new_user()` trigger — Always sets `profiles.role = 'student'` on signup so client payloads cannot escalate privileges.

## RLS Defense-in-Depth Highlights

- `messages`: `SELECT` and `INSERT` allowed **only** if `EXISTS (SELECT 1 FROM group_members WHERE group_id = messages.group_id AND user_id = auth.uid())`.
- `registrations`: Students can update only their own `intention` / `attendance_mode`, **never** `checked_in_at` or `checked_in_by`. Only the event's `organizer_id` (or `admin`) can check attendees in.
- `calendar_connections`: Zero policies for `anon` / `authenticated` — strictly server-side `service_role`.
