import type { FormResult } from "@tribune/shared";
import { CURRENT_SEASON_LABEL, PL_TEAMS_BY_SLUG } from "@tribune/shared";

export type MiniStanding = {
  rank: number;
  slug: string;
  shortName: string;
  name: string;
  played: number;
  points: number;
  gd: number;
  form: FormResult[];
};

export type OverviewFixture = {
  id: string;
  competition: string;
  kickoffAt: string;
  venue: string;
  homeSlug: string;
  awaySlug: string;
  homeScore?: number;
  awayScore?: number;
  homeRank?: number;
  awayRank?: number;
  status: "scheduled" | "finished";
  resultLabel?: "Win" | "Draw" | "Loss";
  broadcasters?: string[];
  isHome: boolean;
};

export type RatedPlayer = {
  id: string;
  name: string;
  position: string;
  number: number;
  avg: number;
  yourScore?: number | null;
};

export type LineupSlot = {
  id: string;
  name: string;
  number: number;
  x: number;
  y: number;
};

export type TransferPreview = {
  id: string;
  playerName: string;
  direction: "in" | "out";
  status: string;
  clubs: string;
  feeLabel: string;
};

export const arsenalOverview = {
  teamSlug: "arsenal" as const,
  teamName: "Arsenal",
  seasonLabel: CURRENT_SEASON_LABEL,
  competitionLabel: "PREMIER LEAGUE — 2026–27",
  defendingChampions: true,
  clubStats: {
    position: 1,
    points: 6,
    played: 2,
    won: 2,
    drawn: 0,
    lost: 0,
    gd: 4,
    ptsFromLeader: 0,
  },
  nextMatch: {
    id: "fx-md3-1",
    competition: "Premier League",
    kickoffAt: "2026-09-13T15:00:00+01:00",
    venue: "St. James' Park",
    homeSlug: "newcastle-united",
    awaySlug: "arsenal",
    homeRank: 10,
    awayRank: 1,
    status: "scheduled" as const,
    broadcasters: ["Sky Sports"],
    isHome: false,
  } satisfies OverviewFixture,
  lastMatch: {
    id: "fx-md2-1",
    competition: "Premier League",
    kickoffAt: "2026-08-30T16:30:00+01:00",
    venue: "Emirates Stadium",
    homeSlug: "arsenal",
    awaySlug: "liverpool",
    homeScore: 2,
    awayScore: 1,
    status: "finished" as const,
    resultLabel: "Win" as const,
    broadcasters: ["Sky Sports", "TNT Sports"],
    isHome: true,
  } satisfies OverviewFixture,
  yourLastMatchScore: 7.45,
  lastMatchAverage: 7.4,
  ratingsComplete: 10,
  ratingsTotal: 11,
  potm: "Bukayo Saka",
  formation: "4-3-3",
  lineup: [
    { id: "1", name: "Raya", number: 22, x: 50, y: 88 },
    { id: "2", name: "White", number: 4, x: 78, y: 68 },
    { id: "3", name: "Saliba", number: 2, x: 62, y: 70 },
    { id: "4", name: "Gabriel", number: 6, x: 38, y: 70 },
    { id: "5", name: "Timber", number: 12, x: 22, y: 68 },
    { id: "6", name: "Rice", number: 41, x: 50, y: 52 },
    { id: "7", name: "Ødegaard", number: 8, x: 62, y: 40 },
    { id: "8", name: "Eze", number: 10, x: 38, y: 40 },
    { id: "9", name: "Saka", number: 7, x: 80, y: 22 },
    { id: "10", name: "Havertz", number: 29, x: 50, y: 18 },
    { id: "11", name: "Madueke", number: 20, x: 20, y: 22 },
  ] satisfies LineupSlot[],
  miniTable: [
    { rank: 1, slug: "arsenal", shortName: "ARS", name: "Arsenal", played: 2, points: 6, gd: 4, form: ["W", "W"] },
    { rank: 2, slug: "brighton", shortName: "BHA", name: "Brighton", played: 2, points: 6, gd: 4, form: ["W", "W"] },
    { rank: 3, slug: "manchester-city", shortName: "MCI", name: "Man City", played: 2, points: 6, gd: 4, form: ["W", "W"] },
    { rank: 4, slug: "brentford", shortName: "BRE", name: "Brentford", played: 2, points: 6, gd: 3, form: ["W", "W"] },
    { rank: 5, slug: "everton", shortName: "EVE", name: "Everton", played: 2, points: 4, gd: 2, form: ["W", "D"] },
  ] satisfies MiniStanding[],
  upcoming: [
    {
      id: "u1",
      competition: "Premier League",
      kickoffAt: "2026-09-13T15:00:00+01:00",
      venue: "St. James' Park",
      homeSlug: "newcastle-united",
      awaySlug: "arsenal",
      status: "scheduled",
      isHome: false,
    },
    {
      id: "u2",
      competition: "Champions League",
      kickoffAt: "2026-09-16T20:00:00+01:00",
      venue: "Emirates Stadium",
      homeSlug: "arsenal",
      awaySlug: "inter",
      status: "scheduled",
      isHome: true,
    },
    {
      id: "u3",
      competition: "Premier League",
      kickoffAt: "2026-09-27T16:30:00+01:00",
      venue: "Stamford Bridge",
      homeSlug: "chelsea",
      awaySlug: "arsenal",
      status: "scheduled",
      isHome: false,
    },
  ] as OverviewFixture[],
  topRated: [
    { id: "p1", name: "Bukayo Saka", position: "RW", number: 7, avg: 8.4 },
    { id: "p2", name: "Declan Rice", position: "DM", number: 41, avg: 8.1 },
    { id: "p3", name: "Martin Ødegaard", position: "AM", number: 8, avg: 7.8 },
    { id: "p4", name: "William Saliba", position: "CB", number: 2, avg: 7.6 },
    { id: "p5", name: "Gabriel Magalhães", position: "CB", number: 6, avg: 7.5 },
  ] satisfies RatedPlayer[],
  transferPreviews: [
    {
      id: "t1",
      playerName: "Bruno Guimarães",
      direction: "in",
      status: "Done",
      clubs: "Newcastle → Arsenal",
      feeLabel: "£75m",
    },
    {
      id: "t2",
      playerName: "Ezri Konsa",
      direction: "in",
      status: "Done",
      clubs: "Aston Villa → Arsenal",
      feeLabel: "£55m",
    },
    {
      id: "t3",
      playerName: "Piero Hincapié",
      direction: "in",
      status: "Done",
      clubs: "Leverkusen → Arsenal",
      feeLabel: "£34.5m",
    },
    {
      id: "t4",
      playerName: "Christos Tzolis",
      direction: "in",
      status: "Done",
      clubs: "Club Brugge → Arsenal",
      feeLabel: "£34m",
    },
    {
      id: "t5",
      playerName: "Leandro Trossard",
      direction: "out",
      status: "Done",
      clubs: "Arsenal → Beşiktaş",
      feeLabel: "£17m",
    },
  ] satisfies TransferPreview[],
  lastMatchRatings: [
    { id: "r1", name: "David Raya", position: "GK", number: 22, avg: 7.2, yourScore: 7.0 },
    { id: "r2", name: "Ben White", position: "RB", number: 4, avg: 6.8, yourScore: 6.5 },
    { id: "r3", name: "William Saliba", position: "CB", number: 2, avg: 7.6, yourScore: 7.5 },
    { id: "r4", name: "Gabriel Magalhães", position: "CB", number: 6, avg: 7.5, yourScore: 7.5 },
    { id: "r5", name: "Jurriën Timber", position: "LB", number: 12, avg: 7.1, yourScore: 7.0 },
    { id: "r6", name: "Declan Rice", position: "DM", number: 41, avg: 8.1, yourScore: 8.0 },
    { id: "r7", name: "Martin Ødegaard", position: "AM", number: 8, avg: 7.8, yourScore: 8.0 },
    { id: "r8", name: "Eberechi Eze", position: "AM", number: 10, avg: 7.4, yourScore: 7.5 },
    { id: "r9", name: "Bukayo Saka", position: "RW", number: 7, avg: 8.4, yourScore: 8.5 },
    { id: "r10", name: "Kai Havertz", position: "ST", number: 29, avg: 7.3, yourScore: 7.0 },
    { id: "r11", name: "Noni Madueke", position: "LW", number: 20, avg: 7.0, yourScore: null },
  ] satisfies RatedPlayer[],
};

export function opponentLabel(slug: string) {
  if (slug === "inter") return { name: "Inter Milan", shortName: "INT", slug: "inter" };
  return (
    PL_TEAMS_BY_SLUG[slug as keyof typeof PL_TEAMS_BY_SLUG] ?? {
      name: slug,
      shortName: slug.slice(0, 3).toUpperCase(),
      slug,
    }
  );
}

export function ratingTone(score: number) {
  if (score >= 7.5) return "text-emerald-600";
  if (score < 5) return "text-attention";
  return "text-ink";
}
