# API Routes Contract — `/api/v1`

Share this document directly with frontend teammates (including Motion site builders).

- **Base URL (local):** `http://localhost:5000/api/v1`
- **Auth header:** `Authorization: Bearer <jwt_token>`
- **Response envelope:**
  - Success: `{ "success": true, "data": ... }`
  - Error: `{ "success": false, "error": { "code": "...", "message": "..." } }`

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Server status, active mode (`demo` / `supabase`), uptime |

## Auth & Profiles

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/signup` | Public | Register a new account (role is always forced to `student`) |
| `POST` | `/auth/login` | Public | Authenticate with email/password, returns `{ token, user }` |
| `GET` | `/auth/demo-accounts` | Public | Lists safe demo personas for hackathon testing (Demo mode) |
| `GET` | `/profiles/me` | Required | Current user's profile, interests, college verification badge |
| `PATCH` | `/profiles/me` | Required | Update display name, bio, major, year, interests, avatar URL |
| `GET` | `/profiles/passport` | Required | **Connect+ Passport** — badges, solo streak, people met, event stamps |

## Events & Sessions

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/events` | Optional | Browse/search/filter events with personalized match %, solo count & open squads |
| `GET` | `/events/:id` | Optional | Full event detail, sessions, **Same Vibe No Names Yet** breakdown, squads, memories |
| `POST` | `/events` | Organizer/Admin | Create event (with optional multi-session list & overlap warnings) |
| `PATCH` | `/events/:id` | Owner/Admin | Update event details or cancel event |
| `POST` | `/events/:id/sessions` | Owner/Admin | Add session with automatic overlap warning check |
| `GET` | `/events/:id/attendees` | Required | Attendee summary + safe list (public names/interests only after registration) |

## Registrations & Attendance

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/events/:id/register` | Required | Register (`{ attendance_mode: "solo" \| "with_friends", vibe_preferences? }`) |
| `DELETE` | `/events/:id/register` | Required | Cancel registration |
| `PATCH` | `/events/:id/attendance` | Required | Set intention (`will_attend`, `running_late`, `unable_to_attend`, `unsure`) |
| `POST` | `/events/:id/check-in` | Owner/Admin | Organizer-only check-in (`{ user_id, checked_in: true }`) |
| `GET` | `/events/:id/attendance-summary` | Owner/Admin | Live counts by intention, check-in, and **Solo-Risk Alerts** |
| `GET` | `/organizer/overview` | Organizer/Admin | Organizer **Belonging Health** metrics across owned events |

## Groups, Solo-to-Squad & Meetup Pins

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/events/:id/groups` | Optional | List event squads with seat capacity, vibe tags & match % |
| `POST` | `/events/:id/groups` | Required | Create a new event-scoped squad with optional Meetup Pin |
| `POST` | `/events/:id/solo-match` | Required | **Hero Feature:** 3-tap Vibe Card auto-matches user into the best compatible squad (or forms a new one) |
| `POST` | `/events/:id/auto-match-all` | Owner/Admin | Organizer 1-click rescue: matches all unmatched solo registrants |
| `GET` | `/groups/:groupId` | Member/Owner | Full squad details, Meetup Pin, members, live pulse, keep-crew-together suggestion |
| `POST` | `/groups/:groupId/join` | Required | Atomic capacity-checked join (`UNIQUE(group_id, user_id)`) |
| `POST` | `/groups/:groupId/leave` | Required | Leave a squad |
| `PATCH` | `/groups/:groupId/meetup` | Member/Owner | Update squad Meetup Pin (spot, time, note) |

## Messages (Event-Scoped Squad Chat Only)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/groups/:groupId/messages` | Member/Owner | Read squad chat history (strictly blocked for non-members) |
| `POST` | `/groups/:groupId/messages` | Member/Owner | Send message to squad (strictly blocked for non-members) |

## Networking Games

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/events/:id/games` | Required | List organizer icebreakers for the event |
| `POST` | `/events/:id/games` | Owner/Admin | Create icebreaker game |
| `POST` | `/games/:gameId/join` | Required | Record student participation |

## Calendar & Smart Reminders

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/calendar/schedule` | Required | Registered events, session overlap warnings, smart reminders |
| `GET` | `/calendar/events/:id/ics` | Optional | Download standard `.ics` calendar invite |
| `GET` | `/calendar/google/status` | Required | Check Google OAuth connection state |
| `GET` | `/calendar/google/auth-url` | Required | Returns OAuth URL (or clear config message if keys unset) |
| `POST` | `/calendar/google/push/:eventId` | Required | Push event to Google Calendar (when connected) |

## Feedback, Memories & AI Summary

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/events/:id/feedback` | Owner/Admin | List student feedback & ratings |
| `POST` | `/events/:id/feedback` | Required | Submit post-event rating, comment & belonging score |
| `GET` | `/events/:id/memories` | Optional | List event memory photos/highlights |
| `POST` | `/events/:id/memories` | Required | Add post-event memory photo URL + caption |
| `GET` | `/events/:id/feedback/summary` | Owner/Admin | Server-side AI Feedback Summary (with smart local fallback) |
