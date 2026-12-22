# Connect+ — Find an event. Find your people.

Connect+ is a full-stack event platform that helps people discover events, meet fellow attendees, and keep memories. Organizers can manage events and check in attendees from their dashboard.

## Features

- **Event Journal** — Browse events by date and explore event details.
- **Solo-to-Squad Matching** — Find a group with shared interests and a meetup point.
- **Live Squad Pulse** — Share arrival plans with your squad.
- **Connect+ Passport** — Collect badges and save event memories.
- **Organizer Dashboard** — Create events, track registrations, and manage attendance.

## Run locally

Requires Node.js 20 or newer.

```bash
npm ci --prefix backend
npm start
```

Open [http://localhost:5000](http://localhost:5000). Choose a demo account on the login page to explore the student or organizer experience.

## Cloud deployment

Connect the repository to Render and use `npm ci --prefix backend` as the build command and `npm start` as the start command. Set `DATABASE_URL` to use PostgreSQL for persistent storage.

See the [Render deployment guide](docs/render-deployment.md) for setup and storage details.

## Project guide

- [Architecture](docs/architecture.md)
- [API reference](docs/api-routes.md)
- [Database schema](docs/database-schema.md)
