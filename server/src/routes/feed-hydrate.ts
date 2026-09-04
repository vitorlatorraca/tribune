import {
  and,
  eq,
  inArray,
} from "drizzle-orm";
import { db } from "../db/index.js";
import {
  bookmarks,
  follows,
  likes,
  pollVotes,
  posts,
  teams,
  users,
} from "../db/schema.js";
import type { FeedPostDto } from "../lib/feed.js";

export async function hydratePosts(
  rows: Array<typeof posts.$inferSelect>,
  viewerId: string | null,
): Promise<FeedPostDto[]> {
  if (rows.length === 0) return [];

  const postIds = rows.map((p) => p.id);
  const authorIds = [...new Set(rows.map((p) => p.authorId))];

  const authors = await db
    .select({
      id: users.id,
      handle: users.handle,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
      role: users.role,
      teamSlug: teams.slug,
      teamShortName: teams.shortName,
    })
    .from(users)
    .leftJoin(teams, eq(users.teamId, teams.id))
    .where(inArray(users.id, authorIds));

  const authorMap = Object.fromEntries(authors.map((a) => [a.id, a]));

  let likedIds = new Set<string>();
  let bookmarkedIds = new Set<string>();
  let followingIds = new Set<string>();
  const pollVoteMap = new Map<string, number>();

  if (viewerId) {
    const [liked, bookmarked, following, votes] = await Promise.all([
      db.select({ postId: likes.postId }).from(likes).where(
        and(eq(likes.userId, viewerId), inArray(likes.postId, postIds)),
      ),
      db.select({ postId: bookmarks.postId }).from(bookmarks).where(
        and(eq(bookmarks.userId, viewerId), inArray(bookmarks.postId, postIds)),
      ),
      db.select({ followingId: follows.followingId }).from(follows).where(
        and(eq(follows.followerId, viewerId), inArray(follows.followingId, authorIds)),
      ),
      db.select({ postId: pollVotes.postId, optionIndex: pollVotes.optionIndex }).from(pollVotes).where(
        and(eq(pollVotes.userId, viewerId), inArray(pollVotes.postId, postIds)),
      ),
    ]);
    likedIds = new Set(liked.map((l) => l.postId));
    bookmarkedIds = new Set(bookmarked.map((b) => b.postId));
    followingIds = new Set(following.map((f) => f.followingId));
    for (const v of votes) pollVoteMap.set(v.postId, v.optionIndex);
  }

  return rows.map((post) => {
    const author = authorMap[post.authorId];
    return {
      id: post.id,
      kind: post.kind,
      body: post.body,
      imageUrl: post.imageUrl,
      pollOptions: post.pollOptions ?? null,
      metadata: post.metadata ?? null,
      likeCount: post.likeCount,
      createdAt: post.createdAt.toISOString(),
      likedByMe: likedIds.has(post.id),
      bookmarkedByMe: bookmarkedIds.has(post.id),
      pollVoteIndex: pollVoteMap.get(post.id) ?? null,
      author: {
        id: author?.id ?? post.authorId,
        handle: author?.handle ?? "unknown",
        displayName: author?.displayName ?? "Unknown",
        avatarUrl: author?.avatarUrl ?? null,
        role: author?.role ?? "fan",
        teamSlug: author?.teamSlug ?? null,
        teamShortName: author?.teamShortName ?? null,
        following: followingIds.has(post.authorId),
      },
    };
  });
}
