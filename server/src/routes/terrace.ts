import { Router } from "express";
import { z } from "zod";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { teams, terraceReplies, terraceTopics, users } from "../db/schema.js";
import type { AuthedRequest } from "../middleware/session.js";
import { requireAuth } from "../middleware/session.js";
import { uuidParam, validationErrorBody } from "../lib/validate.js";

export const terraceRouter = Router();
terraceRouter.param("id", uuidParam);

terraceRouter.get("/topics", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const teamSlug = z.string().parse(req.query.teamSlug ?? req.user!.teamSlug);
    const team = await db.query.teams.findFirst({ where: eq(teams.slug, teamSlug) });
    if (!team) {
      res.status(404).json({ error: "Club not found" });
      return;
    }

    const rows = await db
      .select({
        topic: terraceTopics,
        author: {
          id: users.id,
          handle: users.handle,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(terraceTopics)
      .innerJoin(users, eq(terraceTopics.authorId, users.id))
      .where(eq(terraceTopics.teamId, team.id))
      .orderBy(desc(terraceTopics.createdAt))
      .limit(50);

    res.json({
      topics: rows.map(({ topic, author }) => ({
        id: topic.id,
        title: topic.title,
        body: topic.body,
        replyCount: topic.replyCount,
        createdAt: topic.createdAt.toISOString(),
        author,
        teamSlug: team.slug,
      })),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "teamSlug required" });
      return;
    }
    next(err);
  }
});

const createTopicSchema = z.object({
  title: z.string().min(3).max(160),
  body: z.string().min(1).max(4000),
  teamSlug: z.string().optional(),
});

terraceRouter.post("/topics", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createTopicSchema.parse(req.body);
    const slug = body.teamSlug ?? req.user!.teamSlug;
    if (!slug) {
      res.status(400).json({ error: "Select a club first" });
      return;
    }
    if (req.user!.teamSlug && req.user!.teamSlug !== slug) {
      res.status(403).json({ error: "You can only post on your club terrace" });
      return;
    }

    const team = await db.query.teams.findFirst({ where: eq(teams.slug, slug) });
    if (!team) {
      res.status(404).json({ error: "Club not found" });
      return;
    }

    const [created] = await db
      .insert(terraceTopics)
      .values({
        teamId: team.id,
        authorId: req.user!.id,
        title: body.title.trim(),
        body: body.body.trim(),
      })
      .returning();

    res.status(201).json({
      topic: {
        id: created.id,
        title: created.title,
        body: created.body,
        replyCount: 0,
        createdAt: created.createdAt.toISOString(),
        author: {
          id: req.user!.id,
          handle: req.user!.handle,
          displayName: req.user!.displayName,
          avatarUrl: req.user!.avatarUrl,
        },
        teamSlug: team.slug,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json(validationErrorBody(err));
      return;
    }
    next(err);
  }
});

terraceRouter.get("/topics/:id", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const topic = await db.query.terraceTopics.findFirst({
      where: eq(terraceTopics.id, req.params.id),
    });
    if (!topic) {
      res.status(404).json({ error: "Topic not found" });
      return;
    }

    const author = await db.query.users.findFirst({ where: eq(users.id, topic.authorId) });
    const team = await db.query.teams.findFirst({ where: eq(teams.id, topic.teamId) });
    const replies = await db
      .select({
        reply: terraceReplies,
        author: {
          id: users.id,
          handle: users.handle,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(terraceReplies)
      .innerJoin(users, eq(terraceReplies.authorId, users.id))
      .where(eq(terraceReplies.topicId, topic.id))
      .orderBy(asc(terraceReplies.createdAt));

    res.json({
      topic: {
        id: topic.id,
        title: topic.title,
        body: topic.body,
        replyCount: topic.replyCount,
        createdAt: topic.createdAt.toISOString(),
        author: {
          id: author?.id ?? topic.authorId,
          handle: author?.handle ?? "unknown",
          displayName: author?.displayName ?? "Unknown",
          avatarUrl: author?.avatarUrl ?? null,
        },
        teamSlug: team?.slug ?? "",
      },
      replies: replies.map(({ reply, author: a }) => ({
        id: reply.id,
        body: reply.body,
        createdAt: reply.createdAt.toISOString(),
        author: a,
      })),
    });
  } catch (err) {
    next(err);
  }
});

const replySchema = z.object({
  body: z.string().min(1).max(2000),
});

terraceRouter.post("/topics/:id/replies", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const { body } = replySchema.parse(req.body);
    const topic = await db.query.terraceTopics.findFirst({
      where: eq(terraceTopics.id, req.params.id),
    });
    if (!topic) {
      res.status(404).json({ error: "Topic not found" });
      return;
    }

    const reply = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(terraceReplies)
        .values({
          topicId: topic.id,
          authorId: req.user!.id,
          body: body.trim(),
        })
        .returning();
      await tx
        .update(terraceTopics)
        .set({ replyCount: sql`${terraceTopics.replyCount} + 1` })
        .where(eq(terraceTopics.id, topic.id));
      return created;
    });

    res.status(201).json({
      reply: {
        id: reply.id,
        body: reply.body,
        createdAt: reply.createdAt.toISOString(),
        author: {
          id: req.user!.id,
          handle: req.user!.handle,
          displayName: req.user!.displayName,
          avatarUrl: req.user!.avatarUrl,
        },
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json(validationErrorBody(err));
      return;
    }
    next(err);
  }
});
