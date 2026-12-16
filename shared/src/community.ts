import type { TransferDirection, TransferStatus } from "./types.js";

export interface PlayerRatingDto {
  playerId: string;
  name: string;
  shortName: string | null;
  position: string | null;
  shirtNumber: number | null;
  average: number | null;
  yourScore: number | null;
  voteCount: number;
  photoUrl?: string | null;
  apiFootballId?: number | null;
}

export interface MatchRatingsDto {
  fixtureId: string;
  kickoffAt: string;
  competition: string;
  opponentName: string;
  opponentSlug: string;
  homeScore: number | null;
  awayScore: number | null;
  isHome: boolean;
  yourAverage: number | null;
  crowdAverage: number | null;
  playerOfTheMatch: { playerId: string; name: string; average: number } | null;
  players: PlayerRatingDto[];
}

export interface TransferDto {
  id: string;
  playerName: string;
  direction: TransferDirection;
  status: TransferStatus;
  fromClub: string | null;
  toClub: string | null;
  feeLabel: string | null;
  summary: string | null;
  sellVotes: number;
  buyVotes: number;
  myVote: "sell" | "buy" | null;
  /** Optional UI enrichment (demo / journalist posts) */
  position?: string | null;
  dealType?: string | null;
  fromSlug?: string | null;
  toSlug?: string | null;
  reporterName?: string | null;
  photoUrl?: string | null;
  apiFootballId?: number | null;
  team: {
    id: string;
    slug: string;
    name: string;
    shortName: string;
  };
  createdAt: string;
  /** Last status/fee update, when the source tracks it. */
  updatedAt?: string;
}

export interface TerraceTopicDto {
  id: string;
  title: string;
  body: string;
  replyCount: number;
  createdAt: string;
  author: {
    id: string;
    handle: string;
    displayName: string;
    avatarUrl: string | null;
  };
  teamSlug: string;
}

export interface TerraceReplyDto {
  id: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    handle: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

export interface NewsArticleDto {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  coverUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
  team: {
    id: string;
    slug: string;
    name: string;
    shortName: string;
  };
  author: {
    id: string;
    handle: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

export interface JournalistApplicationDto {
  id: string;
  pitch: string;
  portfolioUrl: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  teamSlug: string;
  teamName: string;
}
