import { Router } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { follows, posts, teams, users } from "../db/schema.js";
import type { AuthedRequest } from "../middleware/session.js";
import { requireAuth } from "../middleware/session.js";
import { hydratePosts } from "./feed-hydrate.js";

export const usersRouter = Router();

async function profileForHandle(handle: string, viewerId: string | null) {
  const row = await db.query.users.findFirst({
    where: eq(users.handle, handle.toLowerCase()),
  });
  if (!row) return null;

  let teamSlug: string | null = null;
  if (row.teamId) {
    const team = await db.query.teams.findFirst({ where: eq(teams.id, row.teamId) });
    teamSlug = team?.slug ?? null;
  }

  const [{ count: following }] = await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(follows)
    .where(eq(follows.followerId, row.id));

  const [{ count: followers }] = await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(follows)
    .where(eq(follows.followingId, row.id));

  let youFollow = false;
  let followsYou = false;
  if (viewerId && viewerId !== row.id) {
    const [outbound, inbound] = await Promise.all([
      db.query.follows.findFirst({
        where: and(eq(follows.followerId, viewerId), eq(follows.followingId, row.id)),
      }),
      db.query.follows.findFirst({
        where: and(eq(follows.followerId, row.id), eq(follows.followingId, viewerId)),
      }),
    ]);
    youFollow = !!outbound;
    followsYou = !!inbound;
  }

  return {
    id: row.id,
    handle: row.handle,
    displayName: row.displayName,
    role: row.role,
    teamSlug,
    avatarUrl: row.avatarUrl,
    bio: row.bio,
    following: following ?? 0,
    followers: followers ?? 0,
    joinedAt: row.createdAt.toISOString(),
    verified: row.role === "journalist" || row.role === "admin",
    youFollow,
    followsYou,
  };
}

usersRouter.get("/:handle", async (req: AuthedRequest, res, next) => {
  try {
    const profile = await profileForHandle(req.params.handle, req.user?.id ?? null);
    if (!profile) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

usersRouter.get("/:handle/posts", async (req: AuthedRequest, res, next) => {
  try {
    const handle = req.params.handle.toLowerCase();
    const author = await db.query.users.findFirst({ where: eq(users.handle, handle) });
    if (!author) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const rows = await db
      .select()
      .from(posts)
      .where(eq(posts.authorId, author.id))
      .orderBy(desc(posts.createdAt))
      .limit(50);
    const hydrated = await hydratePosts(rows, req.user?.id ?? null);
    res.json({ posts: hydrated });
  } catch (err) {
    next(err);
  }
});

usersRouter.get("/:handle/following", async (req: AuthedRequest, res, next) => {
  try {
    const handle = req.params.handle.toLowerCase();
    const owner = await db.query.users.findFirst({ where: eq(users.handle, handle) });
    if (!owner) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const rows = await db
      .select({
        id: users.id,
        handle: users.handle,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        role: users.role,
        teamSlug: teams.slug,
      })
      .from(follows)
      .innerJoin(users, eq(follows.followingId, users.id))
      .leftJoin(teams, eq(users.teamId, teams.id))
      .where(eq(follows.followerId, owner.id));

    const viewerId = req.user?.id ?? null;
    const members = await Promise.all(
      rows.map(async (u) => {
        let followsYou = false;
        let youFollow = false;
        if (viewerId && viewerId !== u.id) {
          const [outbound, inbound] = await Promise.all([
            db.query.follows.findFirst({
              where: and(eq(follows.followerId, viewerId), eq(follows.followingId, u.id)),
            }),
            db.query.follows.findFirst({
              where: and(eq(follows.followerId, u.id), eq(follows.followingId, viewerId)),
            }),
          ]);
          youFollow = !!outbound;
          followsYou = !!inbound;
        }
        return {
          handle: u.handle,
          displayName: u.displayName,
          avatarUrl: u.avatarUrl,
          role: u.role,
          teamSlug: u.teamSlug,
          verified: u.role === "journalist" || u.role === "admin",
          followsYou,
          youFollow,
        };
      }),
    );

    res.json({ following: members });
  } catch (err) {
    next(err);
  }
});

usersRouter.post("/:handle/follow", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const handle = req.params.handle.toLowerCase();
    const target = await db.query.users.findFirst({ where: eq(users.handle, handle) });
    if (!target) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (target.id === req.user!.id) {
      res.status(400).json({ error: "Cannot follow yourself" });
      return;
    }

    const existing = await db.query.follows.findFirst({
      where: and(
        eq(follows.followerId, req.user!.id),
        eq(follows.followingId, target.id),
      ),
    });

    if (existing) {
      await db.delete(follows).where(eq(follows.id, existing.id));
      res.json({ following: false });
      return;
    }

    await db.insert(follows).values({
      followerId: req.user!.id,
      followingId: target.id,
    });
    res.json({ following: true });
  } catch (err) {
    next(err);
  }
});
