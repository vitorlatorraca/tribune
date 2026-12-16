# Tribune

The digital terrace — Premier League social app (season 2026–27).

## Stack

| Layer | Tech |
|-------|------|
| Client | Vite + React 19 + TanStack Query |
| Server | Express + Drizzle ORM |
| Database | PostgreSQL 16 |
| Shared | TypeScript DTOs + personas |

## Quick start

### Prerequisites

- Node.js 20+
- PostgreSQL 16 — **one of:**
  - Docker Desktop → `npm run db:up`
  - [PostgreSQL for Windows](https://www.postgresql.org/download/windows/) with database `tribune`, user `postgres` / password `postgres`

### One-time setup

```bash
npm install
cp .env.example .env
npm run setup
```

This starts Postgres in Docker, runs migrations, and seeds demo data.

### Run locally

```bash
npm run dev
```

- **Client:** http://localhost:5173
- **API:** http://localhost:3010
- **Health (via proxy):** http://localhost:5173/api/health

### Login

Use real login (not demo mode) when Postgres is running locally. These accounts and
the `password123` password exist **only in your local database**: `npm run db:seed`
refuses to run against a non-local `DATABASE_URL` unless `ALLOW_REMOTE_SEED=true`, and then
it generates a random password (or uses `DEMO_SEED_PASSWORD`). If a shared database was
ever seeded with `password123`, rotate those accounts (preview, then confirm —
new passwords print once):

```bash
DATABASE_URL='<production connection string>' npm run db:rotate-demo-passwords -w server -- --dry-run
DATABASE_URL='<production connection string>' CONFIRM_ROTATE_DEMO_PASSWORDS=rotate npm run db:rotate-demo-passwords -w server
```

| Email | Password | Role |
|-------|----------|------|
| `fan@tribune.app` | `password123` | Fan (Arsenal) |
| `admin@tribune.app` | `password123` | Admin (all clubs) |
| `desk@tribune.app` | `password123` | Journalist (league desk) |
| `kop@tribune.app` | `password123` | Fan (Liverpool) |

**Continue in demo mode** works offline without Postgres — useful for UI-only work.

In local development (`npm run dev`) only, if the API/Postgres is down, logging in with a demo account above also falls back to local demo mode automatically (no more stuck “Loading Tribune…” or bare Internal server error).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Client + server together |
| `npm run dev:client` | Vite only (5173) |
| `npm run dev:server` | API only (3010) |
| `npm run setup` | Docker + migrate + seed |
| `npm run db:migrate` | Apply SQL migrations |
| `npm run db:seed` | Seed teams, users, fixtures, feed |
| `npm run sync:football` | Sync live data (needs `API_FOOTBALL_KEY`) |
| `npm run typecheck` | Typecheck all workspaces |

## Environment

Copy `.env.example` to `.env` at the repo root. The server loads it automatically.

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tribune
SESSION_SECRET=change-me-to-a-long-random-string
PORT=3010
CLIENT_ORIGIN=http://localhost:5173
```

Optional: `API_FOOTBALL_KEY` for live fixture/standings sync.

### Production checklist (Vercel > Settings > Environment Variables)

Required, or the API fails fast with a structured log naming the variable:
`DATABASE_URL`, `SESSION_SECRET`. Also set `APP_URL` (public site URL, used in
email links) and `CRON_SECRET`.

Optional, dormant until set (then redeploy):

- Email verification + reset emails: `RESEND_API_KEY`, `EMAIL_FROM` (sender on
  a domain verified in Resend). Without them, signup auto-verifies as before.
- Bot check on signup/login/forgot-password: `TURNSTILE_SECRET_KEY` (server)
  and `VITE_TURNSTILE_SITE_KEY` (baked into the client at build time).

Before deploying a release that adds a migration, run it against production
first: `DATABASE_URL='<production connection string>' npm run db:migrate`.
If the API logs `db_schema_behind`, a migration is missing; `db_unavailable`
means check `DATABASE_URL` and the Postgres instance.

## Architecture

```
client (5173)  ──proxy /api──►  server (3010)  ──►  PostgreSQL (5432)
                                      │
                                 Drizzle ORM
                                 express-session (Postgres store)
```

- Auth: cookie sessions (`tribune.sid`), restored on load via `GET /api/auth/me`
- Feed, fixtures, transfers, ratings, terrace, news — all backed by Postgres when not in demo mode
- Demo mode: Zustand stores with local data when API is offline

## Project layout

```
client/     React SPA
server/     Express API + Drizzle
shared/     Shared types, teams, personas
api/        Vercel serverless wrapper
docs/       Product notes
```
