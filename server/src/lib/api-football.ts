import { CURRENT_SEASON, PREMIER_LEAGUE_ID } from "@tribune/shared";

const BASE_URL = "https://v3.football.api-sports.io";

export const SYNC_LEAGUES = [
  { id: PREMIER_LEAGUE_ID, name: "Premier League" },
  { id: 45, name: "FA Cup" },
  { id: 48, name: "EFL Cup" },
  { id: 2, name: "Champions League" },
  { id: 3, name: "Europa League" },
] as const;

export function getApiFootballKey(): string | undefined {
  return process.env.API_FOOTBALL_KEY?.trim() || undefined;
}

export function getApiFootballSeason(): number {
  return Number(process.env.API_FOOTBALL_SEASON ?? CURRENT_SEASON);
}

export class ApiFootballError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "ApiFootballError";
  }
}

export async function apiFootballFetch<T>(
  path: string,
  params: Record<string, string | number> = {},
): Promise<T> {
  const key = getApiFootballKey();
  if (!key) throw new ApiFootballError("API_FOOTBALL_KEY is not configured");

  const url = new URL(path, BASE_URL);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }

  const res = await fetch(url, {
    headers: {
      "x-apisports-key": key,
    },
  });

  if (!res.ok) {
    throw new ApiFootballError(`API-Football HTTP ${res.status}`, res.status);
  }

  const json = (await res.json()) as {
    errors?: Record<string, string> | string[];
    response: T;
  };

  if (json.errors && Object.keys(json.errors).length > 0) {
    const msg = Array.isArray(json.errors)
      ? json.errors.join(", ")
      : Object.values(json.errors).join(", ");
    throw new ApiFootballError(msg);
  }

  return json.response;
}

/** API-Football fixture item (subset). */
export interface ApiFixture {
  fixture: {
    id: number;
    date: string;
    status: { short: string; elapsed: number | null };
    venue: { name: string | null };
  };
  league: {
    id: number;
    name: string;
    round: string;
    season: number;
  };
  teams: {
    home: { id: number; name: string };
    away: { id: number; name: string };
  };
  goals: { home: number | null; away: number | null };
}

export interface ApiStandingRow {
  rank: number;
  team: { id: number; name: string };
  points: number;
  goalsDiff: number;
  form: string | null;
  all: {
    played: number;
    win: number;
    draw: number;
    lose: number;
    goals: { for: number; against: number };
  };
}

export interface ApiStandingGroup {
  league: {
    standings: ApiStandingRow[][];
  };
}

export function mapFixtureStatus(
  short: string,
): "scheduled" | "live" | "finished" | "postponed" | "cancelled" {
  if (["NS", "TBD"].includes(short)) return "scheduled";
  if (["1H", "2H", "HT", "ET", "BT", "P", "LIVE", "INT"].includes(short)) return "live";
  if (["FT", "AET", "PEN"].includes(short)) return "finished";
  if (["PST", "SUSP"].includes(short)) return "postponed";
  return "cancelled";
}

export function parseForm(form: string | null | undefined): Array<"W" | "D" | "L"> {
  if (!form) return [];
  return form
    .split("")
    .filter((c): c is "W" | "D" | "L" => c === "W" || c === "D" || c === "L")
    .slice(-5);
}

export async function fetchLeagueFixtures(leagueId: number, season: number) {
  return apiFootballFetch<ApiFixture[]>("/fixtures", { league: leagueId, season });
}

export async function fetchStandings(leagueId: number, season: number) {
  const rows = await apiFootballFetch<ApiStandingGroup[]>("/standings", {
    league: leagueId,
    season,
  });
  return rows[0]?.league?.standings?.[0] ?? [];
}

export async function fetchFixtureById(fixtureId: number) {
  const rows = await apiFootballFetch<ApiFixture[]>("/fixtures", { id: fixtureId });
  return rows[0] ?? null;
}

export async function fetchFixtureEvents(fixtureId: number) {
  return apiFootballFetch<
    Array<{
      time: { elapsed: number | null; extra: number | null };
      team: { id: number; name: string };
      player: { name: string | null };
      type: string;
      detail: string;
    }>
  >("/fixtures/events", { fixture: fixtureId });
}

export async function fetchFixtureStats(fixtureId: number) {
  return apiFootballFetch<
    Array<{
      team: { id: number; name: string };
      statistics: Array<{ type: string; value: number | string | null }>;
    }>
  >("/fixtures/statistics", { fixture: fixtureId });
}
