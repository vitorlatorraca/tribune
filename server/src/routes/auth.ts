import { Router } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "../db/index.js";
import { teams, users } from "../db/schema.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import type { AuthedRequest } from "../middleware/session.js";
import { requireAuth } from "../middleware/session.js";
import { destroyUserSessions, establishSession } from "../lib/session-utils.js";

export const authRouter = Router();

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  handle: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/i, "Handle must be letters, numbers, underscore"),
  displayName: z.string().min(2).max(80),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post("/signup", async (req, res, next) => {
  try {
    const body = signupSchema.parse(req.body);
    const email = body.email.toLowerCase().trim();
    const handle = body.handle.toLowerCase().trim();

    const clash = await db.query.users.findFirst({
      where: (u, { or, eq: e }) => or(e(u.email, email), e(u.handle, handle)),
    });
    if (clash) {
      res.status(409).json({ error: "Email or handle already in use" });
      return;
    }

    const passwordHash = await hashPassword(body.password);
    const [created] = await db
      .insert(users)
      .values({
        email,
        handle,
        displayName: body.displayName.trim(),
        passwordHash,
      })
      .returning();

    await establishSession(req, created.id);
    res.status(201).json({
      user: {
        id: created.id,
        email: created.email,
        handle: created.handle,
        displayName: created.displayName,
        teamId: null,
        teamSlug: null,
        role: created.role,
        avatarUrl: null,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.flatten() });
      return;
    }
    next(err);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const email = body.email.toLowerCase().trim();
    const row = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (!row || !(await verifyPassword(body.password, row.passwordHash))) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    let teamSlug: string | null = null;
    if (row.teamId) {
      const team = await db.query.teams.findFirst({ where: eq(teams.id, row.teamId) });
      teamSlug = team?.slug ?? null;
    }

    await establishSession(req, row.id);
    res.json({
      user: {
        id: row.id,
        email: row.email,
        handle: row.handle,
        displayName: row.displayName,
        teamId: row.teamId,
        teamSlug,
        role: row.role,
        avatarUrl: row.avatarUrl,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.flatten() });
      return;
    }
    next(err);
  }
});

authRouter.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("tribune.sid");
    res.json({ ok: true });
  });
});

authRouter.get("/me", (req: AuthedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorised" });
    return;
  }
  res.json({ user: req.user });
});

authRouter.post("/forgot-password", async (req, res, next) => {
  try {
    const email = z.string().email().parse(req.body.email).toLowerCase();
    const row = await db.query.users.findFirst({ where: eq(users.email, email) });
    // Always succeed to avoid account enumeration
    if (row) {
      const token = crypto.randomBytes(32).toString("hex");
      await db
        .update(users)
        .set({
          resetToken: token,
          resetTokenExpiresAt: new Date(Date.now() + 1000 * 60 * 60),
          updatedAt: new Date(),
        })
        .where(eq(users.id, row.id));
      // Email wiring comes later — log in development only
      if (process.env.NODE_ENV !== "production") {
        console.log(`[dev] reset token for ${email}: ${token}`);
      }
    }
    res.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Valid email required" });
      return;
    }
    next(err);
  }
});

authRouter.post("/reset-password", async (req, res, next) => {
  try {
    const body = z
      .object({
        token: z.string().min(16),
        password: z.string().min(8).max(128),
      })
      .parse(req.body);

    const row = await db.query.users.findFirst({
      where: eq(users.resetToken, body.token),
    });
    if (!row || !row.resetTokenExpiresAt || row.resetTokenExpiresAt < new Date()) {
      res.status(400).json({ error: "Invalid or expired token" });
      return;
    }

    await db
      .update(users)
      .set({
        passwordHash: await hashPassword(body.password),
        resetToken: null,
        resetTokenExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, row.id));

    // Anyone holding an old session cookie is signed out.
    await destroyUserSessions(row.id);

    res.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.flatten() });
      return;
    }
    next(err);
  }
});

authRouter.post("/select-club", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const slug = z.string().min(2).parse(req.body.teamSlug);
    const team = await db.query.teams.findFirst({ where: eq(teams.slug, slug) });
    if (!team) {
      res.status(404).json({ error: "Club not found" });
      return;
    }

    await db
      .update(users)
      .set({ teamId: team.id, updatedAt: new Date() })
      .where(eq(users.id, req.user!.id));

    res.json({
      user: {
        ...req.user!,
        teamId: team.id,
        teamSlug: team.slug,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "teamSlug required" });
      return;
    }
    next(err);
  }
});
