export type FormResult = "W" | "D" | "L";

export type PostKind = "text" | "image" | "quote" | "scoreboard" | "poll";

export type FeedTab = "for-you" | "following" | "terrace" | "journalists";

export interface PostMetadata {
  scoreboard?: {
    competition: string;
    homeSlug: string;
    awaySlug: string;
    homeScore: number;
    awayScore: number;
    status: "live" | "finished";
    minute?: number;
  };
  quote?: {
    title: string;
    source: string;
    url?: string;
  };
  pollCounts?: number[];
}

export interface FeedPost {
  id: string;
  kind: PostKind;
  body: string;
  imageUrl: string | null;
  pollOptions: string[] | null;
  metadata: PostMetadata | null;
  likeCount: number;
  createdAt: string;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  pollVoteIndex: number | null;
  author: {
    id: string;
    handle: string;
    displayName: string;
    avatarUrl: string | null;
    role: "fan" | "journalist" | "admin";
    teamSlug: string | null;
    teamShortName: string | null;
    following: boolean;
  };
}

export type TransferStatus =
  | "rumour"
  | "close"
  | "agreed"
  | "confirmed"
  | "done"
  | "rejected";

export type TransferDirection = "in" | "out";

export interface SessionUser {
  id: string;
  email: string;
  handle: string;
  displayName: string;
  teamId: string | null;
  teamSlug: string | null;
  role: "fan" | "journalist" | "admin";
  avatarUrl: string | null;
  emailVerified?: boolean;
}

export interface UserProfileDto {
  id: string;
  handle: string;
  displayName: string;
  role: SessionUser["role"];
  teamSlug: string | null;
  avatarUrl: string | null;
  bio: string | null;
  following: number;
  followers: number;
  joinedAt: string;
  verified: boolean;
  youFollow: boolean;
  followsYou: boolean;
}

export interface UserNetworkMemberDto {
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  role: SessionUser["role"];
  teamSlug: string | null;
  verified: boolean;
  followsYou: boolean;
  youFollow: boolean;
}

export * from "./teams.js";
