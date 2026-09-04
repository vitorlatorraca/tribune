import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { teams, users } from "../db/schema.js";

export type AuthedRequest = Request & {
  user?: {
    id: string;
    email: string;
    handle: string;
    displayName: string;
    teamId: string | null;
    teamSlug: string | null;
    role: "fan" | "journalist" | "admin";
    avatarUrl: string | null;
  };
};

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

export async function loadUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const userId = req.session.userId;
    if (!userId) return next();

    const row = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });
    if (!row) {
      delete req.session.userId;
      return next();
    }

    let teamSlug: string | null = null;
    if (row.teamId) {
      const team = await db.query.teams.findFirst({ where: eq(teams.id, row.teamId) });
      teamSlug = team?.slug ?? null;
    }

    req.user = {
      id: row.id,
      email: row.email,
      handle: row.handle,
      displayName: row.displayName,
      teamId: row.teamId,
      teamSlug,
      role: row.role,
      avatarUrl: row.avatarUrl,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorised" });
    return;
  }
  next();
}

/** Optional auth — attaches user when session exists, never 401s. */
export async function optionalAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  return loadUser(req, res, next);
}
