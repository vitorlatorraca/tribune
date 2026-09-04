import { PL_TEAMS, type TeamSlug } from "@tribune/shared";

/**
 * Local PNGs (football-data.org crests, transparent) live in src/assets/crests.
 * Prefer these over remote URLs so My Club / feed never flash placeholders.
 */
const localPngModules = import.meta.glob("../assets/crests/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const localSvgModules = import.meta.glob("../assets/crests/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

/** football-data.org crest ids — transparent PNGs on their CDN */
export const FOOTBALL_DATA_CREST_IDS: Record<string, number> = {
  arsenal: 57,
  "aston-villa": 58,
  bournemouth: 1044,
  brentford: 402,
  brighton: 397,
  chelsea: 61,
  "coventry-city": 1076,
  "crystal-palace": 354,
  everton: 62,
  fulham: 63,
  "hull-city": 322,
  "ipswich-town": 349,
  "leeds-united": 341,
  liverpool: 64,
  "manchester-city": 65,
  "manchester-united": 66,
  "newcastle-united": 67,
  "nottingham-forest": 351,
  sunderland: 71,
  "tottenham-hotspur": 73,
  /** Champions League opponents / extras */
  inter: 108,
};

function localAssetUrl(slug: string, ext: "png" | "svg"): string | undefined {
  const modules = ext === "png" ? localPngModules : localSvgModules;
  const key = Object.keys(modules).find((k) => k.endsWith(`/${slug}.${ext}`));
  return key ? modules[key] : undefined;
}

export function footballDataCrestUrl(slug: string): string | undefined {
  const id = FOOTBALL_DATA_CREST_IDS[slug];
  if (!id) return undefined;
  return `https://crests.football-data.org/${id}.png`;
}

export function resolveCrest(slug: string, apiFootballId?: number): string {
  const png = localAssetUrl(slug, "png");
  if (png) return png;

  const svg = localAssetUrl(slug, "svg");
  if (svg) return svg;

  const fd = footballDataCrestUrl(slug);
  if (fd) return fd;

  const team = PL_TEAMS.find((t) => t.slug === slug);
  const id = apiFootballId ?? team?.apiFootballId;
  if (id) return `https://media.api-sports.io/football/teams/${id}.png`;

  return `/assets/crests/${slug}.png`;
}

export function isTeamSlug(value: string): value is TeamSlug {
  return PL_TEAMS.some((t) => t.slug === value);
}
