import type { PostKind } from "@tribune/shared";
import type { PostMetadata } from "../db/schema.js";

export type FeedTab = "for-you" | "following" | "terrace" | "journalists";

export interface FeedPostDto {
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

export function emptyPollCounts(options: string[]): number[] {
  return options.map(() => 0);
}
