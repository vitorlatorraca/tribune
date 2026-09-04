# Tribune — Product

**Tagline:** The digital terrace — the newspaper that talks back.

Conceptual Premier League rebuild of Tribuna. UI **en-GB**, domain **Premier League 2026–27** (API-Football league `39`, season `2026`).

## Vision

A club-centric social + journalism hub for English football fans:

1. **Feed** — short posts, polls, scoreboards, follows
2. **My Club** — next match, table, fixtures, transfers, terrace, ratings, news
3. **Transfer Window** — rumours/confirmed with sell/buy votes
4. **Journalism** — approved writers publish team-scoped articles
5. **Fixtures** — list + match centre

Each user has exactly **one** favourite club (`teamId`).

## Brand tokens

| Token | Value | Use |
| --- | --- | --- |
| Floodlight / navy | `#1B3A6B` | Primary action, active nav |
| Floodlight deep | `#122746` | Hero surfaces |
| Attention | `#B4232F` | Destructive / away / L |
| Chalk | `#E8B84A` | Accent on dark (sparingly) |
| Pitch | `#1F7A4C` | Success / W |
| Paper | `#F7F5F1` | Page background |
| Card | `#FFFFFF` | Interactive surfaces |
| Ink | `#12151C` | Body text |
| Fonts | DM Sans + Instrument Serif | UI / display (logo & landing) |

Rules: action accent only on CTAs/active states; crests on transparent SVGs; cards only where interaction needs grouping; My Club Overview is editorial, not a generic dashboard.

## Routes

### Auth
`/`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/select-club`

### App
| Path | Purpose |
| --- | --- |
| `/dashboard` | Feed (For you · Following · Terrace · Journalists) |
| `/my-club` | Club hub (Overview + tabs) |
| `/my-club/table` | Full PL table + form |
| `/my-club/fixtures` | Club fixtures |
| `/my-club/transfers` | Club transfer window |
| `/my-club/terrace` | Club forum |
| `/my-club/ratings` | Fan ratings |
| `/my-club/news` | Club news |
| `/transfers` | Global Transfer Window |
| `/fixtures`, `/fixtures/:matchId` | Matches |
| `/profile/:handle` | Profile |
| `/notifications`, `/messages`, `/bookmarks`, `/settings`, `/explore` | Utility |
| `/journalist` | Editorial desk |

Top nav: Feed · Transfers · My Club · Fixtures · Profile  
My Club tabs: Overview · Table · Fixtures · Transfers · Terrace · Ratings · News

## Data model (Drizzle)

`teams`, `users`, `fixtures`, `standings`, `players`, `posts`, `follows`, `likes`, `bookmarks`, `fan_ratings`, `news_articles`, `transfers`, `terrace_topics`, `terrace_replies`

Sessions: `express-session` + `connect-pg-simple` (Postgres `session` table).

## Crests

Local map: `client/src/assets/crests/{slug}.png` (transparent football-data.org crests)  
Fallback CDN: `https://media.api-sports.io/football/teams/{apiFootballId}.png`  
Resolver: `client/src/lib/crests.ts`

## API-Football sync plan

1. **Bootstrap** — `npm run db:seed` upserts clubs; seeds fallback fixtures/standings if no key; runs live sync when `API_FOOTBALL_KEY` is set
2. **Manual sync** — `npm run sync:football`
3. **Daily cron** — `POST /api/cron/football` (Vercel 06:00 UTC; requires `CRON_SECRET` bearer in production)
4. **Leagues synced** — Premier League (39), FA Cup (45), EFL Cup (48), UCL (2), UEL (3) — cups filtered to PL clubs
5. **On-demand** — match detail enriches events/stats from API when key is present

Env: `API_FOOTBALL_KEY`, `API_FOOTBALL_SEASON=2026`, `CRON_SECRET`

Timezone for display: **Europe/London**. UK broadcasters when present in fixture payload.

## Scaffold status

Done:

- Monorepo `client/` `server/` `shared/` `api/`
- Auth routes + select-club
- Nav shell + stub pages
- My Club Overview (Arsenal mock, visual target)
- 20 club crests + PL 2026–27 roster (incl. Coventry, Ipswich, Hull)
- **Feed v1** — compose (280), polls, scoreboard attach, like, bookmark, follow, tabs, bookmarks page
- **Fixtures + table** — API-Football sync, filters, match detail, My Club table/fixtures
- **Fan ratings** — 1.0–10.0 step 0.25, PotM, club supporters only
- **Transfer Window** — sell/buy dual votes, semantic statuses
- **Terrace** — club topics + replies
- **News / journalist** — apply → approve → publish team-scoped articles

MVP slice backlog complete.
