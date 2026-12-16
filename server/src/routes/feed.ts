import { Router } from "express";
import { z } from "zod";
import {
  and,
  desc,
  eq,
  inArray,
  lt,
  or,
  sql,
} from "drizzle-orm";
import { db } from "../db/index.js";
import type { PostMetadata } from "../db/schema.js";
import {
  bookmarks,
  follows,
  likes,
  pollVotes,
  posts,
  teams,
  users,
} from "../db/schema.js";
import { emptyPollCounts, type FeedTab } from "../lib/feed.js";
import type { AuthedRequest } from "../middleware/session.js";
import { requireAuth } from "../middleware/session.js";
import { hydratePosts } from "./feed-hydrate.js";
import { imageUrlSchema, pageLimitSchema, uuidParam, validationErrorBody } from "../lib/validate.js";

export const feedRouter = Router();
feedRouter.param("postId", uuidParam);

const tabSchema = z.enum(["for-you", "following", "terrace", "journalists"]);

feedRouter.get("/", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const tab = tabSchema.parse(req.query.tab ?? "for-you") as FeedTab;
    const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
    const limit = pageLimitSchema.parse(req.query.limit);
    const viewer = req.user!;

    let viewerTeamId: string | null = null;
    if (viewer.teamId) {
      viewerTeamId = viewer.teamId;
    } else if (viewer.teamSlug) {
      const team = await db.query.teams.findFirst({
        where: eq(teams.slug, viewer.teamSlug),
      });
      viewerTeamId = team?.id ?? null;
    }

    const baseQuery = db.select().from(posts);

    let rows: Array<typeof posts.$inferSelect>;

    if (tab === "following") {
      const followed = await db
        .select({ followingId: follows.followingId })
        .from(follows)
        .where(eq(follows.followerId, viewer.id));
      const ids = followed.map((f) => f.followingId);
      if (ids.length === 0) {
        res.json({ posts: [], nextCursor: null });
        return;
      }
      rows = await baseQuery
        .where(
          and(
            inArray(posts.authorId, ids),
            cursor ? lt(posts.createdAt, new Date(cursor)) : undefined,
          ),
        )
        .orderBy(desc(posts.createdAt))
        .limit(limit);
    } else if (tab === "terrace" && viewerTeamId) {
      const clubAuthors = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.teamId, viewerTeamId));
      const ids = clubAuthors.map((a) => a.id);
      if (ids.length === 0) {
        res.json({ posts: [], nextCursor: null });
        return;
      }
      rows = await baseQuery
        .where(
          and(
            inArray(posts.authorId, ids),
            cursor ? lt(posts.createdAt, new Date(cursor)) : undefined,
          ),
        )
        .orderBy(desc(posts.createdAt))
        .limit(limit);
    } else if (tab === "journalists") {
      const journalists = await db
        .select({ id: users.id })
        .from(users)
        .where(or(eq(users.role, "journalist"), eq(users.role, "admin")));
      const ids = journalists.map((j) => j.id);
      rows = await baseQuery
        .where(
          and(
            inArray(posts.authorId, ids),
            cursor ? lt(posts.createdAt, new Date(cursor)) : undefined,
          ),
        )
        .orderBy(desc(posts.createdAt))
        .limit(limit);
    } else {
      rows = await baseQuery
        .where(cursor ? lt(posts.createdAt, new Date(cursor)) : undefined)
        .orderBy(desc(posts.createdAt))
        .limit(limit);
    }

    const hydrated = await hydratePosts(rows, viewer.id);
    const nextCursor =
      rows.length === limit ? rows[rows.length - 1].createdAt.toISOString() : null;

    res.json({ posts: hydrated, nextCursor });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Invalid tab" });
      return;
    }
    next(err);
  }
});

feedRouter.get("/bookmarks", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const viewer = req.user!;
    const saved = await db
      .select({ post: posts })
      .from(bookmarks)
      .innerJoin(posts, eq(bookmarks.postId, posts.id))
      .where(eq(bookmarks.userId, viewer.id))
      .orderBy(desc(bookmarks.createdAt))
      .limit(50);

    const hydrated = await hydratePosts(
      saved.map((s) => s.post),
      viewer.id,
    );
    res.json({ posts: hydrated });
  } catch (err) {
    next(err);
  }
});

const createSchema = z.object({
  body: z.string().min(1).max(280),
  kind: z.enum(["text", "poll", "scoreboard"]).default("text"),
  pollOptions: z.array(z.string().min(1).max(80)).min(2).max(4).optional(),
  scoreboard: z
    .object({
      competition: z.string().min(1).max(80),
      homeSlug: z.string().min(1),
      awaySlug: z.string().min(1),
      homeScore: z.number().int().min(0),
      awayScore: z.number().int().min(0),
      status: z.enum(["live", "finished"]),
      minute: z.number().int().min(0).max(120).optional(),
    })
    .optional(),
  imageUrl: imageUrlSchema.optional(),
});

feedRouter.post("/", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createSchema.parse(req.body);
    let kind = body.kind;
    let metadata: PostMetadata | undefined;
    let pollOptions = body.pollOptions;

    if (body.kind === "poll") {
      if (!pollOptions || pollOptions.length < 2) {
        res.status(400).json({ error: "Poll requires 2–4 options" });
        return;
      }
      metadata = { pollCounts: emptyPollCounts(pollOptions) };
    } else if (body.kind === "scoreboard" && body.scoreboard) {
      kind = "scoreboard";
      metadata = { scoreboard: body.scoreboard };
    }

    const [created] = await db
      .insert(posts)
      .values({
        authorId: req.user!.id,
        kind,
        body: body.body.trim(),
        imageUrl: body.imageUrl,
        pollOptions: pollOptions ?? null,
        metadata: metadata ?? null,
      })
      .returning();

    const [hydrated] = await hydratePosts([created], req.user!.id);
    res.status(201).json({ post: hydrated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json(validationErrorBody(err));
      return;
    }
    next(err);
  }
});

async function postExists(postId: string) {
  const [row] = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, postId)).limit(1);
  return Boolean(row);
}

feedRouter.post("/:postId/like", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const postId = req.params.postId;
    const userId = req.user!.id;
    if (!(await postExists(postId))) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    // Toggle in one transaction; the unique index makes double clicks harmless.
    const liked = await db.transaction(async (tx) => {
      const removed = await tx
        .delete(likes)
        .where(and(eq(likes.userId, userId), eq(likes.postId, postId)))
        .returning({ id: likes.id });
      if (removed.length > 0) {
        await tx
          .update(posts)
          .set({ likeCount: sql`GREATEST(${posts.likeCount} - 1, 0)` })
          .where(eq(posts.id, postId));
        return false;
      }
      const inserted = await tx
        .insert(likes)
        .values({ userId, postId })
        .onConflictDoNothing()
        .returning({ id: likes.id });
      if (inserted.length > 0) {
        await tx
          .update(posts)
          .set({ likeCount: sql`${posts.likeCount} + 1` })
          .where(eq(posts.id, postId));
      }
      return true;
    });
    res.json({ liked });
  } catch (err) {
    next(err);
  }
});

feedRouter.post("/:postId/bookmark", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const postId = req.params.postId;
    const userId = req.user!.id;
    if (!(await postExists(postId))) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const removed = await db
      .delete(bookmarks)
      .where(and(eq(bookmarks.userId, userId), eq(bookmarks.postId, postId)))
      .returning({ id: bookmarks.id });
    if (removed.length > 0) {
      res.json({ bookmarked: false });
      return;
    }

    await db.insert(bookmarks).values({ userId, postId }).onConflictDoNothing();
    res.json({ bookmarked: true });
  } catch (err) {
    next(err);
  }
});

const pollVoteSchema = z.object({
  optionIndex: z.number().int().min(0).max(3),
});

feedRouter.post("/:postId/poll-vote", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const postId = req.params.postId;
    const { optionIndex } = pollVoteSchema.parse(req.body);
    const userId = req.user!.id;

    const post = await db.query.posts.findFirst({ where: eq(posts.id, postId) });
    if (!post || post.kind !== "poll" || !post.pollOptions) {
      res.status(404).json({ error: "Poll not found" });
      return;
    }
    if (optionIndex >= post.pollOptions.length) {
      res.status(400).json({ error: "Invalid option" });
      return;
    }

    // Upsert the vote and recount from poll_votes inside one transaction, with
    // the post row locked, so concurrent votes are never lost.
    const optionCount = post.pollOptions.length;
    const counts = await db.transaction(async (tx) => {
      await tx.select({ id: posts.id }).from(posts).where(eq(posts.id, postId)).for("update");
      await tx
        .insert(pollVotes)
        .values({ userId, postId, optionIndex })
        .onConflictDoUpdate({
          target: [pollVotes.userId, pollVotes.postId],
          set: { optionIndex },
        });
      const tally = await tx
        .select({ optionIndex: pollVotes.optionIndex, votes: sql<number>`count(*)::int` })
        .from(pollVotes)
        .where(eq(pollVotes.postId, postId))
        .groupBy(pollVotes.optionIndex);
      const next = Array.from({ length: optionCount }, () => 0);
      for (const t of tally) if (t.optionIndex < optionCount) next[t.optionIndex] = t.votes;
      await tx
        .update(posts)
        .set({ metadata: { ...(post.metadata ?? {}), pollCounts: next } })
        .where(eq(posts.id, postId));
      return next;
    });

    res.json({ optionIndex, pollCounts: counts });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json(validationErrorBody(err));
      return;
    }
    next(err);
  }
});
