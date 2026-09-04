import { CURRENT_SEASON } from "@tribune/shared";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { fixtures, standings, teams } from "../db/schema.js";
import {
  ApiFootballError,
  fetchLeagueFixtures,
  fetchStandings,
  getApiFootballSeason,
  mapFixtureStatus,
  parseForm,
  SYNC_LEAGUES,
} from "../lib/api-football.js";

export interface SyncResult {
  standings: number;
  fixtures: number;
  leagues: string[];
  season: number;
}

async function teamIdByApiId(): Promise<Map<number, string>> {
  const rows = await db.select({ id: teams.id, apiFootballId: teams.apiFootballId }).from(teams);
  return new Map(rows.map((r) => [r.apiFootballId, r.id]));
}

export async function syncStandings(season = getApiFootballSeason()): Promise<number> {
  const apiRows = await fetchStandings(39, season);
  const teamMap = await teamIdByApiId();
  let count = 0;

  for (const row of apiRows) {
    const teamId = teamMap.get(row.team.id);
    if (!teamId) continue;

    const values = {
      season,
      teamId,
      rank: row.rank,
      played: row.all.played,
      won: row.all.win,
      drawn: row.all.draw,
      lost: row.all.lose,
      goalsFor: row.all.goals.for,
      goalsAgainst: row.all.goals.against,
      goalDiff: row.goalsDiff,
      points: row.points,
      form: parseForm(row.form),
      updatedAt: new Date(),
    };

    const existing = await db.query.standings.findFirst({
      where: (s, { and, eq: e }) => and(e(s.season, season), e(s.teamId, teamId)),
    });

    if (existing) {
      await db.update(standings).set(values).where(eq(standings.id, existing.id));
    } else {
      await db.insert(standings).values(values);
    }
    count += 1;
  }

  return count;
}

export async function syncFixtures(season = getApiFootballSeason()): Promise<number> {
  const teamMap = await teamIdByApiId();
  const plTeamApiIds = new Set(teamMap.keys());
  let total = 0;

  for (const league of SYNC_LEAGUES) {
    let apiFixtures;
    try {
      apiFixtures = await fetchLeagueFixtures(league.id, season);
    } catch (err) {
      console.warn(`Skipping league ${league.name}:`, err instanceof Error ? err.message : err);
      continue;
    }

    for (const fx of apiFixtures) {
      const homeId = teamMap.get(fx.teams.home.id);
      const awayId = teamMap.get(fx.teams.away.id);

      // PL: require both teams. Cups/UEFA: at least one PL club.
      if (league.id === 39) {
        if (!homeId || !awayId) continue;
      } else {
        const hasPlClub =
          plTeamApiIds.has(fx.teams.home.id) || plTeamApiIds.has(fx.teams.away.id);
        if (!hasPlClub || !homeId || !awayId) continue;
      }

      const values = {
        apiFootballId: fx.fixture.id,
        season,
        competition: fx.league.name || league.name,
        round: fx.league.round,
        kickoffAt: new Date(fx.fixture.date),
        status: mapFixtureStatus(fx.fixture.status.short),
        homeTeamId: homeId,
        awayTeamId: awayId,
        homeScore: fx.goals.home,
        awayScore: fx.goals.away,
        venue: fx.fixture.venue?.name ?? null,
        broadcasters: [] as string[],
        raw: fx as unknown as Record<string, unknown>,
        updatedAt: new Date(),
      };

      const existing = await db.query.fixtures.findFirst({
        where: eq(fixtures.apiFootballId, fx.fixture.id),
      });

      if (existing) {
        await db.update(fixtures).set(values).where(eq(fixtures.id, existing.id));
      } else {
        await db.insert(fixtures).values(values);
      }
      total += 1;
    }
  }

  return total;
}

export async function syncAll(): Promise<SyncResult> {
  const season = getApiFootballSeason();
  const standingsCount = await syncStandings(season);
  const fixturesCount = await syncFixtures(season);

  return {
    standings: standingsCount,
    fixtures: fixturesCount,
    leagues: SYNC_LEAGUES.map((l) => l.name),
    season,
  };
}

export async function syncIfConfigured(): Promise<SyncResult | null> {
  try {
    return await syncAll();
  } catch (err) {
    if (err instanceof ApiFootballError && err.message.includes("not configured")) {
      return null;
    }
    throw err;
  }
}

/** Remove fixtures whose teams are no longer in our PL roster. */
export async function pruneOrphanFixtures() {
  const allTeams = await db.select({ id: teams.id }).from(teams);
  const ids = allTeams.map((t) => t.id);
  if (ids.length === 0) return;

  const allFixtures = await db.select().from(fixtures);
  for (const fx of allFixtures) {
    if (!ids.includes(fx.homeTeamId) || !ids.includes(fx.awayTeamId)) {
      await db.delete(fixtures).where(eq(fixtures.id, fx.id));
    }
  }
}
