# Connect+ — Integrated Events Room & Google Calendar App

## Included Flow

1. **`index.html`** — Live Connect+ login/register screen (matches the uploaded crimson/pink/purple glass theme). Connects directly to `POST /api/v1/auth/login` and `POST /api/v1/auth/signup` with 1-click demo personas.
2. **`calendar.html`** — Digital monthly calendar showing **event counts per date** from the live Connect+ backend **plus** your synced Google Calendar events (when configured).
3. **`events-room.html`** — Embeds the untouched **`events-room-original.html`** alongside live events for the selected date.
4. **`discovery.html`** — Embeds the **new untouched `discovery-events.html`** alongside live Connect+ modules: registration, **1:1 Buddy Duo / Mini Squad** matcher (with Warm Auto-Reroute), attendee list, members-only group chat, device photo **file uploads**, feedback/ratings, AI summary (for organizers), and Connect+ Passport.

## Preserved Original Files (Byte-for-Byte Unchanged)

- `login.html` — original uploaded login page.
- `events-room-original.html` — original uploaded Events Room / Folio Room page.
- `discovery-events.html` — **new replacement** uploaded Discover Events page.

## Quick Run (One Command!)

From the `connect+` root folder:

```powershell
cd C:\Users\CH.TEJA\Desktop\connect+
npm.cmd start
```

Open **`http://localhost:5000/app/`** in your browser!

*(The React + Vite app in `frontend/` also continues working at `http://localhost:5173`.)*

## Connect Real Google Calendar (Optional)

1. Go to https://console.cloud.google.com/ and enable **Google Calendar API**.
2. Create an OAuth 2.0 Client ID (**Web application**).
3. Add `http://localhost:5000` (and `http://localhost:8000` if serving separately) under **Authorized JavaScript origins**.
4. Paste your Client ID into `google-calendar-config.js` replacing `PASTE_YOUR_GOOGLE_OAUTH_CLIENT_ID_HERE`.
5. Refresh `calendar.html` and click **Connect Google Calendar**.
