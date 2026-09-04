import type { FixtureDto, FormResult, StandingRowDto } from "@tribune/shared";

/** Premier League matchday label (API-Football style). */
export function plRoundLabel(matchday: number) {
  return `Regular Season - ${matchday}`;
}

export function parsePlMatchday(round: string | null | undefined): number {
  if (!round) return 0;
  const m = round.match(/(\d+)\s*$/);
  return m ? Number(m[1]) : 0;
}

export const demoStandings: StandingRowDto[] = [
  { rank: 1, played: 2, won: 2, drawn: 0, lost: 0, goalsFor: 5, goalsAgainst: 1, goalDiff: 4, points: 6, form: ["W", "W"], team: { id: "t-ars", slug: "arsenal", name: "Arsenal", shortName: "ARS" } },
  { rank: 2, played: 2, won: 2, drawn: 0, lost: 0, goalsFor: 6, goalsAgainst: 2, goalDiff: 4, points: 6, form: ["W", "W"], team: { id: "t-bha", slug: "brighton", name: "Brighton & Hove Albion", shortName: "BHA" } },
  { rank: 3, played: 2, won: 2, drawn: 0, lost: 0, goalsFor: 5, goalsAgainst: 1, goalDiff: 4, points: 6, form: ["W", "W"], team: { id: "t-mci", slug: "manchester-city", name: "Manchester City", shortName: "MCI" } },
  { rank: 4, played: 2, won: 2, drawn: 0, lost: 0, goalsFor: 4, goalsAgainst: 1, goalDiff: 3, points: 6, form: ["W", "W"], team: { id: "t-bre", slug: "brentford", name: "Brentford", shortName: "BRE" } },
  { rank: 5, played: 2, won: 1, drawn: 1, lost: 0, goalsFor: 3, goalsAgainst: 1, goalDiff: 2, points: 4, form: ["W", "D"], team: { id: "t-eve", slug: "everton", name: "Everton", shortName: "EVE" } },
  { rank: 6, played: 2, won: 1, drawn: 1, lost: 0, goalsFor: 4, goalsAgainst: 3, goalDiff: 1, points: 4, form: ["W", "D"], team: { id: "t-che", slug: "chelsea", name: "Chelsea", shortName: "CHE" } },
  { rank: 7, played: 2, won: 1, drawn: 1, lost: 0, goalsFor: 3, goalsAgainst: 2, goalDiff: 1, points: 4, form: ["W", "D"], team: { id: "t-ful", slug: "fulham", name: "Fulham", shortName: "FUL" } },
  { rank: 8, played: 2, won: 1, drawn: 0, lost: 1, goalsFor: 4, goalsAgainst: 3, goalDiff: 1, points: 3, form: ["L", "W"], team: { id: "t-hul", slug: "hull-city", name: "Hull City", shortName: "HUL" } },
  { rank: 9, played: 2, won: 1, drawn: 0, lost: 1, goalsFor: 3, goalsAgainst: 3, goalDiff: 0, points: 3, form: ["L", "W"], team: { id: "t-ips", slug: "ipswich-town", name: "Ipswich Town", shortName: "IPS" } },
  { rank: 10, played: 2, won: 0, drawn: 2, lost: 0, goalsFor: 3, goalsAgainst: 3, goalDiff: 0, points: 2, form: ["D", "D"], team: { id: "t-new", slug: "newcastle-united", name: "Newcastle United", shortName: "NEW" } },
  { rank: 11, played: 2, won: 0, drawn: 2, lost: 0, goalsFor: 2, goalsAgainst: 2, goalDiff: 0, points: 2, form: ["D", "D"], team: { id: "t-lee", slug: "leeds-united", name: "Leeds United", shortName: "LEE" } },
  { rank: 12, played: 2, won: 0, drawn: 1, lost: 1, goalsFor: 2, goalsAgainst: 3, goalDiff: -1, points: 1, form: ["D", "L"], team: { id: "t-liv", slug: "liverpool", name: "Liverpool", shortName: "LIV" } },
  { rank: 13, played: 2, won: 0, drawn: 1, lost: 1, goalsFor: 1, goalsAgainst: 2, goalDiff: -1, points: 1, form: ["L", "D"], team: { id: "t-bou", slug: "bournemouth", name: "AFC Bournemouth", shortName: "BOU" } },
  { rank: 14, played: 2, won: 0, drawn: 1, lost: 1, goalsFor: 1, goalsAgainst: 3, goalDiff: -2, points: 1, form: ["L", "D"], team: { id: "t-sun", slug: "sunderland", name: "Sunderland", shortName: "SUN" } },
  { rank: 15, played: 2, won: 0, drawn: 1, lost: 1, goalsFor: 1, goalsAgainst: 3, goalDiff: -2, points: 1, form: ["L", "D"], team: { id: "t-nfo", slug: "nottingham-forest", name: "Nottingham Forest", shortName: "NFO" } },
  { rank: 16, played: 2, won: 0, drawn: 1, lost: 1, goalsFor: 0, goalsAgainst: 2, goalDiff: -2, points: 1, form: ["L", "D"], team: { id: "t-cry", slug: "crystal-palace", name: "Crystal Palace", shortName: "CRY" } },
  { rank: 17, played: 2, won: 0, drawn: 0, lost: 2, goalsFor: 1, goalsAgainst: 4, goalDiff: -3, points: 0, form: ["L", "L"], team: { id: "t-mun", slug: "manchester-united", name: "Manchester United", shortName: "MUN" } },
  { rank: 18, played: 2, won: 0, drawn: 0, lost: 2, goalsFor: 0, goalsAgainst: 5, goalDiff: -5, points: 0, form: ["L", "L"], team: { id: "t-cov", slug: "coventry-city", name: "Coventry City", shortName: "COV" } },
  { rank: 19, played: 2, won: 0, drawn: 0, lost: 2, goalsFor: 0, goalsAgainst: 5, goalDiff: -5, points: 0, form: ["L", "L"], team: { id: "t-tot", slug: "tottenham-hotspur", name: "Tottenham Hotspur", shortName: "TOT" } },
  { rank: 20, played: 2, won: 0, drawn: 0, lost: 2, goalsFor: 1, goalsAgainst: 7, goalDiff: -6, points: 0, form: ["L", "L"], team: { id: "t-avl", slug: "aston-villa", name: "Aston Villa", shortName: "AVL" } },
];

function fx(
  id: string,
  competition: string,
  round: string,
  kickoffAt: string,
  status: FixtureDto["status"],
  home: FixtureDto["homeTeam"],
  away: FixtureDto["awayTeam"],
  homeScore: number | null,
  awayScore: number | null,
  venue: string,
  clubSlug?: string,
): FixtureDto {
  let resultForClub: FormResult | null | undefined;
  if (clubSlug && status === "finished" && homeScore != null && awayScore != null) {
    const isHome = home.slug === clubSlug;
    const gf = isHome ? homeScore : awayScore;
    const ga = isHome ? awayScore : homeScore;
    resultForClub = gf > ga ? "W" : gf < ga ? "L" : "D";
  }
  return {
    id,
    apiFootballId: null,
    season: 2026,
    competition,
    round,
    kickoffAt,
    status,
    homeScore,
    awayScore,
    venue,
    broadcasters: status === "scheduled" ? ["Sky Sports"] : ["TNT Sports"],
    homeTeam: home,
    awayTeam: away,
    resultForClub,
  };
}

const teams = {
  ars: { id: "t-ars", slug: "arsenal", name: "Arsenal", shortName: "ARS" },
  liv: { id: "t-liv", slug: "liverpool", name: "Liverpool", shortName: "LIV" },
  cov: { id: "t-cov", slug: "coventry-city", name: "Coventry City", shortName: "COV" },
  new: { id: "t-new", slug: "newcastle-united", name: "Newcastle United", shortName: "NEW" },
  bha: { id: "t-bha", slug: "brighton", name: "Brighton & Hove Albion", shortName: "BHA" },
  avl: { id: "t-avl", slug: "aston-villa", name: "Aston Villa", shortName: "AVL" },
  mci: { id: "t-mci", slug: "manchester-city", name: "Manchester City", shortName: "MCI" },
  bou: { id: "t-bou", slug: "bournemouth", name: "AFC Bournemouth", shortName: "BOU" },
  bre: { id: "t-bre", slug: "brentford", name: "Brentford", shortName: "BRE" },
  tot: { id: "t-tot", slug: "tottenham-hotspur", name: "Tottenham Hotspur", shortName: "TOT" },
  mun: { id: "t-mun", slug: "manchester-united", name: "Manchester United", shortName: "MUN" },
  ful: { id: "t-ful", slug: "fulham", name: "Fulham", shortName: "FUL" },
  che: { id: "t-che", slug: "chelsea", name: "Chelsea", shortName: "CHE" },
};

/** Snapshot: MD1–2 played, MD3+ scheduled (in-world date ~1 Sep 2026). */
export const demoFixtures: FixtureDto[] = [
  // MD1
  fx("fx-md1-1", "Premier League", plRoundLabel(1), "2026-08-22T19:00:00+01:00", "finished", teams.liv, teams.new, 2, 2, "Anfield"),
  fx("fx-md1-2", "Premier League", plRoundLabel(1), "2026-08-22T15:00:00+01:00", "finished", teams.bre, teams.tot, 3, 0, "Gtech Community Stadium"),
  fx("fx-md1-3", "Premier League", plRoundLabel(1), "2026-08-22T15:00:00+01:00", "finished", teams.mun, teams.ful, 0, 2, "Old Trafford"),
  fx("fx-md1-4", "Premier League", plRoundLabel(1), "2026-08-23T15:00:00+01:00", "finished", teams.bha, teams.avl, 4, 0, "American Express Stadium"),
  fx("fx-md1-5", "Premier League", plRoundLabel(1), "2026-08-23T15:00:00+01:00", "finished", teams.mci, teams.bou, 2, 1, "Etihad Stadium"),
  fx("fx-md1-6", "Premier League", plRoundLabel(1), "2026-08-23T15:00:00+01:00", "finished", teams.ars, teams.cov, 3, 0, "Emirates Stadium", "arsenal"),
  // MD2
  fx("fx-md2-1", "Premier League", plRoundLabel(2), "2026-08-30T16:30:00+01:00", "finished", teams.ars, teams.liv, 2, 1, "Emirates Stadium", "arsenal"),
  fx("fx-md2-2", "Premier League", plRoundLabel(2), "2026-08-30T14:00:00+01:00", "finished", teams.bha, teams.che, 2, 2, "American Express Stadium"),
  fx("fx-md2-3", "Premier League", plRoundLabel(2), "2026-08-30T14:00:00+01:00", "finished", teams.mci, teams.new, 3, 1, "Etihad Stadium"),
  fx("fx-md2-4", "Premier League", plRoundLabel(2), "2026-08-30T14:00:00+01:00", "finished", teams.tot, teams.ful, 1, 1, "Tottenham Hotspur Stadium"),
  // MD3+
  fx("fx-md3-1", "Premier League", plRoundLabel(3), "2026-09-13T15:00:00+01:00", "scheduled", teams.new, teams.ars, null, null, "St. James' Park", "arsenal"),
  fx("fx-md5-1", "Premier League", plRoundLabel(5), "2026-09-27T16:30:00+01:00", "scheduled", teams.che, teams.ars, null, null, "Stamford Bridge", "arsenal"),
  fx("fx-md6-1", "Premier League", plRoundLabel(6), "2026-10-04T14:00:00+01:00", "scheduled", teams.ars, teams.bha, null, null, "Emirates Stadium", "arsenal"),
];

export function filterDemoFixtures(
  items: FixtureDto[],
  filter: "all" | "upcoming" | "results",
  teamSlug?: string,
) {
  let list = [...items];
  if (teamSlug) {
    list = list.filter(
      (f) => f.homeTeam.slug === teamSlug || f.awayTeam.slug === teamSlug,
    );
  }
  if (filter === "upcoming") {
    list = list.filter((f) => f.status === "scheduled" || f.status === "live");
  } else if (filter === "results") {
    list = list.filter((f) => f.status === "finished");
  }
  list.sort((a, b) => {
    const dir = filter === "results" ? -1 : 1;
    return dir * (new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime());
  });
  return list;
}

export function groupByCompetition(items: FixtureDto[]) {
  const groups = new Map<string, FixtureDto[]>();
  for (const fx of items) {
    const arr = groups.get(fx.competition) ?? [];
    arr.push(fx);
    groups.set(fx.competition, arr);
  }
  return [...groups.entries()].sort(([a], [b]) => {
    if (a === "Premier League") return -1;
    if (b === "Premier League") return 1;
    return a.localeCompare(b);
  });
}

/** Group PL fixtures by matchday (round), newest matchday first for results. */
export function groupByRound(items: FixtureDto[], newestFirst = false) {
  const groups = new Map<number, { label: string; items: FixtureDto[] }>();
  for (const fx of items) {
    const md = parsePlMatchday(fx.round) || 0;
    const label = fx.round ?? "Other";
    const cur = groups.get(md) ?? { label, items: [] };
    cur.items.push(fx);
    groups.set(md, cur);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (newestFirst ? b - a : a - b))
    .map(([, g]) => g);
}
