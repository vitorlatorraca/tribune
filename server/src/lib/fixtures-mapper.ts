import type { FixtureDto, FormResult } from "@tribune/shared";
import type { fixtures as fixturesTable } from "../db/schema.js";

type FixtureRow = typeof fixturesTable.$inferSelect;

export function clubResult(
  fx: FixtureRow,
  clubTeamId: string,
  homeTeamId: string,
  awayTeamId: string,
): FormResult | null {
  if (fx.status !== "finished") return null;
  if (fx.homeScore == null || fx.awayScore == null) return null;

  const isHome = clubTeamId === homeTeamId;
  const gf = isHome ? fx.homeScore : fx.awayScore;
  const ga = isHome ? fx.awayScore : fx.homeScore;
  if (gf > ga) return "W";
  if (gf < ga) return "L";
  return "D";
}

export function toFixtureDto(
  fx: FixtureRow,
  home: { id: string; slug: string; name: string; shortName: string },
  away: { id: string; slug: string; name: string; shortName: string },
  clubTeamId?: string | null,
): FixtureDto {
  return {
    id: fx.id,
    apiFootballId: fx.apiFootballId,
    season: fx.season,
    competition: fx.competition,
    round: fx.round,
    kickoffAt: fx.kickoffAt.toISOString(),
    status: fx.status,
    homeScore: fx.homeScore,
    awayScore: fx.awayScore,
    venue: fx.venue,
    broadcasters: fx.broadcasters ?? [],
    homeTeam: home,
    awayTeam: away,
    resultForClub:
      clubTeamId != null ? clubResult(fx, clubTeamId, home.id, away.id) : undefined,
  };
}
