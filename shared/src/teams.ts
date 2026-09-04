/** Premier League 2026–27 — 20 clubs. API-Football league id = 39, season = 2026. */

export type TeamSlug =
  | "arsenal"
  | "aston-villa"
  | "bournemouth"
  | "brentford"
  | "brighton"
  | "chelsea"
  | "coventry-city"
  | "crystal-palace"
  | "everton"
  | "fulham"
  | "hull-city"
  | "ipswich-town"
  | "leeds-united"
  | "liverpool"
  | "manchester-city"
  | "manchester-united"
  | "newcastle-united"
  | "nottingham-forest"
  | "sunderland"
  | "tottenham-hotspur";

export interface PlTeam {
  slug: TeamSlug;
  name: string;
  shortName: string;
  /** API-Football team id */
  apiFootballId: number;
  stadium: string;
  city: string;
  primaryColor: string;
  secondaryColor: string;
}

export const PREMIER_LEAGUE_ID = 39;
export const CURRENT_SEASON = 2026;
export const CURRENT_SEASON_LABEL = "2026–27";

export const PL_TEAMS: readonly PlTeam[] = [
  {
    slug: "arsenal",
    name: "Arsenal",
    shortName: "ARS",
    apiFootballId: 42,
    stadium: "Emirates Stadium",
    city: "London",
    primaryColor: "#EF0107",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "aston-villa",
    name: "Aston Villa",
    shortName: "AVL",
    apiFootballId: 66,
    stadium: "Villa Park",
    city: "Birmingham",
    primaryColor: "#670E36",
    secondaryColor: "#95BFE5",
  },
  {
    slug: "bournemouth",
    name: "AFC Bournemouth",
    shortName: "BOU",
    apiFootballId: 35,
    stadium: "Vitality Stadium",
    city: "Bournemouth",
    primaryColor: "#DA291C",
    secondaryColor: "#000000",
  },
  {
    slug: "brentford",
    name: "Brentford",
    shortName: "BRE",
    apiFootballId: 55,
    stadium: "Gtech Community Stadium",
    city: "London",
    primaryColor: "#E30613",
    secondaryColor: "#FBB800",
  },
  {
    slug: "brighton",
    name: "Brighton & Hove Albion",
    shortName: "BHA",
    apiFootballId: 51,
    stadium: "American Express Stadium",
    city: "Brighton",
    primaryColor: "#0057B8",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "chelsea",
    name: "Chelsea",
    shortName: "CHE",
    apiFootballId: 49,
    stadium: "Stamford Bridge",
    city: "London",
    primaryColor: "#034694",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "coventry-city",
    name: "Coventry City",
    shortName: "COV",
    apiFootballId: 71,
    stadium: "Coventry Building Society Arena",
    city: "Coventry",
    primaryColor: "#77B3DE",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "crystal-palace",
    name: "Crystal Palace",
    shortName: "CRY",
    apiFootballId: 52,
    stadium: "Selhurst Park",
    city: "London",
    primaryColor: "#1B458F",
    secondaryColor: "#C4122E",
  },
  {
    slug: "everton",
    name: "Everton",
    shortName: "EVE",
    apiFootballId: 45,
    stadium: "Hill Dickinson Stadium",
    city: "Liverpool",
    primaryColor: "#003399",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "fulham",
    name: "Fulham",
    shortName: "FUL",
    apiFootballId: 36,
    stadium: "Craven Cottage",
    city: "London",
    primaryColor: "#000000",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "hull-city",
    name: "Hull City",
    shortName: "HUL",
    apiFootballId: 64,
    stadium: "MKM Stadium",
    city: "Hull",
    primaryColor: "#F5A12D",
    secondaryColor: "#000000",
  },
  {
    slug: "ipswich-town",
    name: "Ipswich Town",
    shortName: "IPS",
    apiFootballId: 57,
    stadium: "Portman Road",
    city: "Ipswich",
    primaryColor: "#0044A9",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "leeds-united",
    name: "Leeds United",
    shortName: "LEE",
    apiFootballId: 63,
    stadium: "Elland Road",
    city: "Leeds",
    primaryColor: "#FFCD00",
    secondaryColor: "#1D428A",
  },
  {
    slug: "liverpool",
    name: "Liverpool",
    shortName: "LIV",
    apiFootballId: 40,
    stadium: "Anfield",
    city: "Liverpool",
    primaryColor: "#C8102E",
    secondaryColor: "#00B2A9",
  },
  {
    slug: "manchester-city",
    name: "Manchester City",
    shortName: "MCI",
    apiFootballId: 50,
    stadium: "Etihad Stadium",
    city: "Manchester",
    primaryColor: "#6CABDD",
    secondaryColor: "#1C2C5B",
  },
  {
    slug: "manchester-united",
    name: "Manchester United",
    shortName: "MUN",
    apiFootballId: 33,
    stadium: "Old Trafford",
    city: "Manchester",
    primaryColor: "#DA291C",
    secondaryColor: "#FBE122",
  },
  {
    slug: "newcastle-united",
    name: "Newcastle United",
    shortName: "NEW",
    apiFootballId: 34,
    stadium: "St. James' Park",
    city: "Newcastle",
    primaryColor: "#241F20",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "nottingham-forest",
    name: "Nottingham Forest",
    shortName: "NFO",
    apiFootballId: 65,
    stadium: "City Ground",
    city: "Nottingham",
    primaryColor: "#DD0000",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "sunderland",
    name: "Sunderland",
    shortName: "SUN",
    apiFootballId: 746,
    stadium: "Stadium of Light",
    city: "Sunderland",
    primaryColor: "#EB172B",
    secondaryColor: "#FFFFFF",
  },
  {
    slug: "tottenham-hotspur",
    name: "Tottenham Hotspur",
    shortName: "TOT",
    apiFootballId: 47,
    stadium: "Tottenham Hotspur Stadium",
    city: "London",
    primaryColor: "#132257",
    secondaryColor: "#FFFFFF",
  },
] as const;

export const PL_TEAMS_BY_SLUG: Record<TeamSlug, PlTeam> = Object.fromEntries(
  PL_TEAMS.map((t) => [t.slug, t]),
) as Record<TeamSlug, PlTeam>;

export function getTeamBySlug(slug: string): PlTeam | undefined {
  return PL_TEAMS.find((t) => t.slug === slug);
}

export function apiFootballCrestUrl(apiFootballId: number): string {
  return `https://media.api-sports.io/football/teams/${apiFootballId}.png`;
}

/** Transparent crest CDN (preferred for UI). */
export function footballDataCrestUrl(footballDataId: number): string {
  return `https://crests.football-data.org/${footballDataId}.png`;
}
