import { Router } from "express";
import { z } from "zod";
import { validationErrorBody } from "../lib/validate.js";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "../db/index.js";
import { teams, users } from "../db/schema.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import type { AuthedRequest } from "../middleware/session.js";
import { requireAuth } from "../middleware/session.js";
import { destroyUserSessions, establishSession } from "../lib/session-utils.js";
import { sendEmail } from "../lib/mailer.js";
import { clearHits, hit, limitByIp } from "../lib/rate-limit.js";
import { isDeployed } from "../lib/env.js";

/** Reset tokens are stored hashed, so a database leak can't be used to reset passwords. */
function hashResetToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/** Base URL for links in emails. Never derived from the Host header on a deployment. */
function appBaseUrl(req: { protocol: string; get(name: string): string | undefined }) {
  const configured = process.env.APP_URL ?? process.env.CLIENT_ORIGIN;
  if (configured) return configured.replace(/\/$/, "");
  if (isDeployed()) return null;
  return `${req.protocol}://${req.get("host")}`;
}

export const authRouter = Router();

const signupSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  handle: z
    .string()
    .min(3, "Handle must be at least 3 characters")
    .max(30, "Handle must be at most 30 characters")
    .regex(/^[a-z0-9_]+$/i, "Handle must be letters, numbers, underscore"),
  displayName: z.string().min(2, "Display name is too short").max(80),
});

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1),
});

authRouter.post("/signup", limitByIp("signup", 10, 3600), async (req, res, next) => {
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
      res.status(400).json(validationErrorBody(err));
      return;
    }
    // Two signups racing on the same email/handle: the unique index decides,
    // and the loser gets a clear 409 instead of a 500.
    if ((err as { code?: string })?.code === "23505") {
      res.status(409).json({ error: "Email or handle already in use" });
      return;
    }
    next(err);
  }
});

authRouter.post("/login", limitByIp("login", 30, 900), async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const email = body.email.toLowerCase().trim();
    const emailKey = `login:email:${email}`;
    // 10 attempts per account per 15 minutes, whatever IP they come from.
    if (!(await hit(emailKey, 10, 900))) {
      res.status(429).json({ error: "Too many attempts. Try again in a few minutes." });
      return;
    }
    const row = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (!row || !(await verifyPassword(body.password, row.passwordHash))) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    await clearHits(emailKey);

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
      res.status(400).json(validationErrorBody(err));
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

authRouter.post("/forgot-password", limitByIp("forgot", 10, 3600), async (req, res, next) => {
  try {
    const email = z.string().email("Enter a valid email address").parse(req.body.email).toLowerCase();
    // At most 3 reset emails per address per hour (silently capped, no enumeration).
    if (!(await hit(`forgot:email:${email}`, 3, 3600))) {
      res.json({ ok: true });
      return;
    }
    const row = await db.query.users.findFirst({ where: eq(users.email, email) });
    // Always succeed to avoid account enumeration
    if (row) {
      const token = crypto.randomBytes(32).toString("hex");
      await db
        .update(users)
        .set({
          resetToken: hashResetToken(token),
          resetTokenExpiresAt: new Date(Date.now() + 1000 * 60 * 60),
          updatedAt: new Date(),
        })
        .where(eq(users.id, row.id));

      const base = appBaseUrl(req);
      const link = base ? `${base}/reset-password?token=${token}` : null;
      const sent = link
        ? await sendEmail(
            row.email,
            "Reset your Tribune password",
            `Someone asked to reset the password for your Tribune account.\n\n` +
              `Open this link within one hour to choose a new password:\n${link}\n\n` +
              `If it wasn't you, you can ignore this email.`,
          )
        : false;
      if (!sent) {
        if (isDeployed()) {
          console.warn("Password reset requested but email is not configured (RESEND_API_KEY, EMAIL_FROM, APP_URL).");
        } else {
          console.log(`[dev] reset link for ${email}: ${link ?? token}`);
        }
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

authRouter.post("/reset-password", limitByIp("reset", 20, 3600), async (req, res, next) => {
  try {
    const body = z
      .object({
        token: z.string().min(16),
        password: z.string().min(8, "Password must be at least 8 characters").max(128),
      })
      .parse(req.body);

    const row = await db.query.users.findFirst({
      where: eq(users.resetToken, hashResetToken(body.token)),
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
      res.status(400).json(validationErrorBody(err));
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
