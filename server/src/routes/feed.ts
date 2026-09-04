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

export const feedRouter = Router();

const tabSchema = z.enum(["for-you", "following", "terrace", "journalists"]);

feedRouter.get("/", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const tab = tabSchema.parse(req.query.tab ?? "for-you") as FeedTab;
    const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
    const limit = Math.min(Number(req.query.limit ?? 20), 50);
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
  imageUrl: z.string().url().optional(),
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
      res.status(400).json({ error: err.flatten() });
      return;
    }
    next(err);
  }
});

feedRouter.post("/:postId/like", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const postId = req.params.postId;
    const userId = req.user!.id;
    const existing = await db.query.likes.findFirst({
      where: and(eq(likes.userId, userId), eq(likes.postId, postId)),
    });

    if (existing) {
      await db.delete(likes).where(eq(likes.id, existing.id));
      await db
        .update(posts)
        .set({ likeCount: sql`GREATEST(${posts.likeCount} - 1, 0)` })
        .where(eq(posts.id, postId));
      res.json({ liked: false });
      return;
    }

    await db.insert(likes).values({ userId, postId });
    await db
      .update(posts)
      .set({ likeCount: sql`${posts.likeCount} + 1` })
      .where(eq(posts.id, postId));
    res.json({ liked: true });
  } catch (err) {
    next(err);
  }
});

feedRouter.post("/:postId/bookmark", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const postId = req.params.postId;
    const userId = req.user!.id;
    const existing = await db.query.bookmarks.findFirst({
      where: and(eq(bookmarks.userId, userId), eq(bookmarks.postId, postId)),
    });

    if (existing) {
      await db.delete(bookmarks).where(eq(bookmarks.id, existing.id));
      res.json({ bookmarked: false });
      return;
    }

    await db.insert(bookmarks).values({ userId, postId });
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

    const existing = await db.query.pollVotes.findFirst({
      where: and(eq(pollVotes.userId, userId), eq(pollVotes.postId, postId)),
    });

    const counts = [...(post.metadata?.pollCounts ?? emptyPollCounts(post.pollOptions))];
    while (counts.length < post.pollOptions.length) counts.push(0);

    if (existing) {
      if (existing.optionIndex === optionIndex) {
        res.json({ optionIndex, pollCounts: counts });
        return;
      }
      counts[existing.optionIndex] = Math.max(0, counts[existing.optionIndex] - 1);
      await db
        .update(pollVotes)
        .set({ optionIndex })
        .where(eq(pollVotes.id, existing.id));
    } else {
      await db.insert(pollVotes).values({ userId, postId, optionIndex });
    }

    counts[optionIndex] += 1;
    await db
      .update(posts)
      .set({ metadata: { ...(post.metadata ?? {}), pollCounts: counts } })
      .where(eq(posts.id, postId));

    res.json({ optionIndex, pollCounts: counts });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.flatten() });
      return;
    }
    next(err);
  }
});
