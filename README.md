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
ever seeded with `password123`, run `npm run db:rotate-demo-passwords -w server` against it.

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
| `npm run check` | Build shared + typecheck + build client and server (same as CI) |

## Environment

Copy `.env.example` to `.env` at the repo root. The server loads it automatically.

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tribune
SESSION_SECRET=change-me-to-a-long-random-string
PORT=3010
CLIENT_ORIGIN=http://localhost:5173
```

Optional: `API_FOOTBALL_KEY` for live fixture/standings sync.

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

## Production (Vercel)

Required environment variables (Settings → Environment Variables → Production):
`DATABASE_URL` (use the pooled Neon connection string) and `SESSION_SECRET`
(a long random value). The app refuses to boot without them. Also set
`CRON_SECRET`, `API_FOOTBALL_KEY`, `APP_URL` (public site URL, used in
password-reset links) and the Resend variables for reset e-mails — see
`.env.example` for the full list.

Health checks:

- `GET /api/health` — the serverless function is up (no database query).
- `GET /api/health?deep=1` — also pings Postgres; `503` with `"db":
  "unreachable"` means the function is up but the database is not.

## Troubleshooting

| Symptom | Likely cause |
|---------|--------------|
| Every `/api/*` route returns 500 `FUNCTION_INVOCATION_FAILED` | The deployed bundle cannot resolve `@tribune/shared` at runtime, or a required env var is missing. Check the function log in Vercel first. |
| `/api/health` ok but `?deep=1` is 503 | `DATABASE_URL` wrong/unreachable, or the database is paused. |
| Signup says email/handle already in use | The account exists — log in, or use Forgot password. |
| Login works locally, fails in production | Cookie/origin mismatch: front end and API must share one origin, or set `SESSION_COOKIE_SAMESITE=none` and `CLIENT_ORIGIN` deliberately. |
| Reset e-mail never arrives | `RESEND_API_KEY` / `EMAIL_FROM` / `APP_URL` not set in production. |
