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
    emailVerified: boolean;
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

    // One query: user plus club slug.
    const [found] = await db
      .select({ user: users, teamSlug: teams.slug })
      .from(users)
      .leftJoin(teams, eq(teams.id, users.teamId))
      .where(eq(users.id, userId))
      .limit(1);
    if (!found) {
      delete req.session.userId;
      return next();
    }
    const row = found.user;
    const teamSlug = found.teamSlug ?? null;

    req.user = {
      id: row.id,
      email: row.email,
      handle: row.handle,
      displayName: row.displayName,
      teamId: row.teamId,
      teamSlug,
      role: row.role,
      avatarUrl: row.avatarUrl,
      emailVerified: Boolean(row.emailVerifiedAt),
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
