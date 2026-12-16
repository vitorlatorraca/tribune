import { Router } from "express";
import { z } from "zod";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  journalistApplications,
  newsArticles,
  teams,
  users,
} from "../db/schema.js";
import type { AuthedRequest } from "../middleware/session.js";
import { requireAuth } from "../middleware/session.js";
import { httpsUrlSchema, imageUrlSchema, uuidParam, validationErrorBody } from "../lib/validate.js";

export const newsRouter = Router();
newsRouter.param("id", uuidParam);

function slugify(title: string) {
  return `${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 180)}-${Date.now().toString(36)}`;
}

newsRouter.get("/", async (req, res, next) => {
  try {
    const teamSlug = typeof req.query.teamSlug === "string" ? req.query.teamSlug : undefined;
    let teamId: string | undefined;
    if (teamSlug) {
      const team = await db.query.teams.findFirst({ where: eq(teams.slug, teamSlug) });
      if (!team) {
        res.status(404).json({ error: "Club not found" });
        return;
      }
      teamId = team.id;
    }

    const rows = await db
      .select({
        article: newsArticles,
        team: {
          id: teams.id,
          slug: teams.slug,
          name: teams.name,
          shortName: teams.shortName,
        },
        author: {
          id: users.id,
          handle: users.handle,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(newsArticles)
      .innerJoin(teams, eq(newsArticles.teamId, teams.id))
      .innerJoin(users, eq(newsArticles.authorId, users.id))
      .where(
        and(
          isNotNull(newsArticles.publishedAt),
          teamId ? eq(newsArticles.teamId, teamId) : undefined,
        ),
      )
      .orderBy(desc(newsArticles.publishedAt))
      .limit(50);

    res.json({
      articles: rows.map(({ article, team, author }) => ({
        id: article.id,
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt,
        body: article.body,
        coverUrl: article.coverUrl,
        publishedAt: article.publishedAt?.toISOString() ?? null,
        createdAt: article.createdAt.toISOString(),
        team,
        author,
      })),
    });
  } catch (err) {
    next(err);
  }
});

const applySchema = z.object({
  pitch: z.string().min(40).max(2000),
  portfolioUrl: httpsUrlSchema.optional(),
  teamSlug: z.string().optional(),
});

newsRouter.post("/apply", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    if (req.user!.role === "journalist" || req.user!.role === "admin") {
      res.status(400).json({ error: "Already a journalist" });
      return;
    }

    const body = applySchema.parse(req.body);
    const slug = body.teamSlug ?? req.user!.teamSlug;
    if (!slug) {
      res.status(400).json({ error: "Select a club first" });
      return;
    }

    const team = await db.query.teams.findFirst({ where: eq(teams.slug, slug) });
    if (!team) {
      res.status(404).json({ error: "Club not found" });
      return;
    }

    const existing = await db.query.journalistApplications.findFirst({
      where: and(
        eq(journalistApplications.userId, req.user!.id),
        eq(journalistApplications.status, "pending"),
      ),
    });
    if (existing) {
      res.status(409).json({ error: "You already have a pending application" });
      return;
    }

    const [created] = await db
      .insert(journalistApplications)
      .values({
        userId: req.user!.id,
        teamId: team.id,
        pitch: body.pitch.trim(),
        portfolioUrl: body.portfolioUrl,
      })
      .returning();

    res.status(201).json({
      application: {
        id: created.id,
        pitch: created.pitch,
        portfolioUrl: created.portfolioUrl,
        status: created.status,
        createdAt: created.createdAt.toISOString(),
        teamSlug: team.slug,
        teamName: team.name,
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

newsRouter.get("/desk/mine", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const apps = await db
      .select()
      .from(journalistApplications)
      .where(eq(journalistApplications.userId, req.user!.id))
      .orderBy(desc(journalistApplications.createdAt))
      .limit(1);

    const app = apps[0];
    if (!app) {
      res.json({ application: null, role: req.user!.role });
      return;
    }

    const team = await db.query.teams.findFirst({ where: eq(teams.id, app.teamId) });
    res.json({
      role: req.user!.role,
      application: {
        id: app.id,
        pitch: app.pitch,
        portfolioUrl: app.portfolioUrl,
        status: app.status,
        createdAt: app.createdAt.toISOString(),
        teamSlug: team?.slug ?? "",
        teamName: team?.name ?? "",
      },
    });
  } catch (err) {
    next(err);
  }
});

newsRouter.get("/desk/applications", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    if (req.user!.role !== "admin") {
      res.status(403).json({ error: "Admin only" });
      return;
    }

    const rows = await db
      .select({
        application: journalistApplications,
        team: teams,
        user: {
          id: users.id,
          handle: users.handle,
          displayName: users.displayName,
        },
      })
      .from(journalistApplications)
      .innerJoin(teams, eq(journalistApplications.teamId, teams.id))
      .innerJoin(users, eq(journalistApplications.userId, users.id))
      .where(eq(journalistApplications.status, "pending"))
      .orderBy(desc(journalistApplications.createdAt));

    res.json({
      applications: rows.map(({ application, team, user }) => ({
        id: application.id,
        pitch: application.pitch,
        portfolioUrl: application.portfolioUrl,
        status: application.status,
        createdAt: application.createdAt.toISOString(),
        teamSlug: team.slug,
        teamName: team.name,
        user,
      })),
    });
  } catch (err) {
    next(err);
  }
});

newsRouter.post(
  "/desk/applications/:id/approve",
  requireAuth,
  async (req: AuthedRequest, res, next) => {
    try {
      if (req.user!.role !== "admin") {
        res.status(403).json({ error: "Admin only" });
        return;
      }

      const app = await db.query.journalistApplications.findFirst({
        where: eq(journalistApplications.id, req.params.id),
      });
      if (!app || app.status !== "pending") {
        res.status(404).json({ error: "Application not found" });
        return;
      }

      await db
        .update(journalistApplications)
        .set({ status: "approved", reviewedAt: new Date() })
        .where(eq(journalistApplications.id, app.id));

      await db
        .update(users)
        .set({ role: "journalist", teamId: app.teamId, updatedAt: new Date() })
        .where(eq(users.id, app.userId));

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

const publishSchema = z.object({
  title: z.string().min(5).max(200),
  excerpt: z.string().max(320).optional(),
  body: z.string().min(20).max(50000),
  coverUrl: imageUrlSchema.optional(),
  teamSlug: z.string().optional(),
});

newsRouter.post("/", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    if (req.user!.role !== "journalist" && req.user!.role !== "admin") {
      res.status(403).json({ error: "Journalist access required" });
      return;
    }

    const body = publishSchema.parse(req.body);
    const slug = body.teamSlug ?? req.user!.teamSlug;
    if (!slug) {
      res.status(400).json({ error: "teamSlug required" });
      return;
    }

    const team = await db.query.teams.findFirst({ where: eq(teams.slug, slug) });
    if (!team) {
      res.status(404).json({ error: "Club not found" });
      return;
    }

    const [created] = await db
      .insert(newsArticles)
      .values({
        authorId: req.user!.id,
        teamId: team.id,
        title: body.title.trim(),
        slug: slugify(body.title),
        excerpt: body.excerpt?.trim() ?? body.body.trim().slice(0, 180),
        body: body.body.trim(),
        coverUrl: body.coverUrl,
        publishedAt: new Date(),
      })
      .returning();

    res.status(201).json({
      article: {
        id: created.id,
        title: created.title,
        slug: created.slug,
        excerpt: created.excerpt,
        body: created.body,
        coverUrl: created.coverUrl,
        publishedAt: created.publishedAt?.toISOString() ?? null,
        createdAt: created.createdAt.toISOString(),
        team: {
          id: team.id,
          slug: team.slug,
          name: team.name,
          shortName: team.shortName,
        },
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

newsRouter.get("/:slug", async (req, res, next) => {
  try {
    const row = await db
      .select({
        article: newsArticles,
        team: {
          id: teams.id,
          slug: teams.slug,
          name: teams.name,
          shortName: teams.shortName,
        },
        author: {
          id: users.id,
          handle: users.handle,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(newsArticles)
      .innerJoin(teams, eq(newsArticles.teamId, teams.id))
      .innerJoin(users, eq(newsArticles.authorId, users.id))
      .where(eq(newsArticles.slug, req.params.slug))
      .limit(1);

    const first = row[0];
    if (!first || !first.article.publishedAt) {
      res.status(404).json({ error: "Article not found" });
      return;
    }

    res.json({
      article: {
        id: first.article.id,
        title: first.article.title,
        slug: first.article.slug,
        excerpt: first.article.excerpt,
        body: first.article.body,
        coverUrl: first.article.coverUrl,
        publishedAt: first.article.publishedAt.toISOString(),
        createdAt: first.article.createdAt.toISOString(),
        team: first.team,
        author: first.author,
      },
    });
  } catch (err) {
    next(err);
  }
});
