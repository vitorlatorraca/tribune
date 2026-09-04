import type { FormResult } from "./types.js";

export type FixtureStatus = "scheduled" | "live" | "finished" | "postponed" | "cancelled";

export type FixtureFilter = "all" | "upcoming" | "results";

export interface FixtureTeamRef {
  id: string;
  slug: string;
  name: string;
  shortName: string;
}

export interface FixtureDto {
  id: string;
  apiFootballId: number | null;
  season: number;
  competition: string;
  round: string | null;
  kickoffAt: string;
  status: FixtureStatus;
  homeScore: number | null;
  awayScore: number | null;
  venue: string | null;
  broadcasters: string[];
  homeTeam: FixtureTeamRef;
  awayTeam: FixtureTeamRef;
  /** W/D/L from the viewer's club perspective, when teamSlug filter is set */
  resultForClub?: FormResult | null;
}

export interface FixtureDetailDto extends FixtureDto {
  events: Array<{
    minute: number;
    teamSlug: string | null;
    player: string | null;
    type: string;
    detail: string;
  }>;
  statistics: Array<{
    teamSlug: string | null;
    teamName: string;
    stats: Array<{ label: string; value: string }>;
  }>;
}

export interface StandingRowDto {
  rank: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  form: FormResult[];
  team: FixtureTeamRef;
}
