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
import { isEmailConfigured, sendEmail } from "../lib/mailer.js";
import { verifyTurnstile } from "../lib/turnstile.js";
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

/**
 * Email verification is enforced only when transactional email can actually
 * be sent (RESEND_API_KEY + EMAIL_FROM) and links can be built (APP_URL or
 * CLIENT_ORIGIN). Until then signup auto-verifies, exactly as before, so a
 * deploy without keys never locks anyone out.
 */
function verificationActive(req: { protocol: string; get(name: string): string | undefined }) {
  if (!isEmailConfigured()) return false;
  if (!appBaseUrl(req)) {
    console.warn(
      JSON.stringify({
        level: "warn",
        event: "email_verification_skipped_no_app_url",
        hint: "Set APP_URL in Vercel > Settings > Environment Variables (Production) to enable email verification.",
      }),
    );
    return false;
  }
  return true;
}

async function sendVerificationEmail(
  req: { protocol: string; get(name: string): string | undefined },
  user: { id: string; email: string },
): Promise<boolean> {
  const base = appBaseUrl(req);
  if (!base) return false;
  const token = crypto.randomBytes(32).toString("hex");
  await db
    .update(users)
    .set({
      emailVerificationToken: hashResetToken(token),
      emailVerificationExpiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));
  const sent = await sendEmail(
    user.email,
    "Verify your Tribune email",
    `Welcome to Tribune.\n\n` +
      `Confirm this email address within 24 hours to finish creating your account:\n` +
      `${base}/verify-email?token=${token}\n\n` +
      `If you didn't sign up, you can ignore this email.`,
  );
  if (!sent) {
    console.warn(
      JSON.stringify({
        level: "warn",
        event: "verification_email_not_sent",
        hint: "Check RESEND_API_KEY and EMAIL_FROM (verified domain) in Vercel environment variables.",
      }),
    );
  }
  return sent;
}

/** Dormant unless TURNSTILE_SECRET_KEY is set. Sends 403 and returns false. */
async function passTurnstile(
  req: { body?: { turnstileToken?: string }; ip?: string },
  res: { status(code: number): { json(body: unknown): unknown } },
): Promise<boolean> {
  if (await verifyTurnstile(req.body?.turnstileToken, req.ip)) return true;
  res.status(403).json({ error: "Bot check failed. Please try again.", code: "turnstile_failed" });
  return false;
}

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
  turnstileToken: z.string().max(4096).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  turnstileToken: z.string().max(4096).optional(),
});

authRouter.post("/signup", limitByIp("signup", 10, 3600), async (req, res, next) => {
  try {
    if (!(await passTurnstile(req, res))) return;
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
    const mustVerify = verificationActive(req);
    const [created] = await db
      .insert(users)
      .values({
        email,
        handle,
        displayName: body.displayName.trim(),
        passwordHash,
        emailVerifiedAt: mustVerify ? null : new Date(),
      })
      .returning();

    if (mustVerify) {
      await sendVerificationEmail(req, created);
      res.status(201).json({
        emailVerificationRequired: true,
        user: {
          id: created.id,
          email: created.email,
          handle: created.handle,
          displayName: created.displayName,
          teamId: null,
          teamSlug: null,
          role: created.role,
          avatarUrl: null,
          emailVerified: false,
        },
      });
      return;
    }

    await establishSession(req, created.id);
    res.status(201).json({
      emailVerificationRequired: false,
      user: {
        id: created.id,
        email: created.email,
        handle: created.handle,
        displayName: created.displayName,
        teamId: null,
        teamSlug: null,
        role: created.role,
        avatarUrl: null,
        emailVerified: true,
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

authRouter.post("/login", limitByIp("login", 30, 900), async (req, res, next) => {
  try {
    if (!(await passTurnstile(req, res))) return;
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
    if (!row.emailVerifiedAt && isEmailConfigured()) {
      res.status(403).json({
        error: "Please verify your email first. Check your inbox for the verification link.",
        code: "email_unverified",
      });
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
        emailVerified: Boolean(row.emailVerifiedAt),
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

authRouter.post("/verify-email", limitByIp("verify", 20, 3600), async (req, res, next) => {
  try {
    const { token } = z.object({ token: z.string().min(10) }).parse(req.body);
    const row = await db.query.users.findFirst({
      where: eq(users.emailVerificationToken, hashResetToken(token)),
    });
    if (!row || !row.emailVerificationExpiresAt || row.emailVerificationExpiresAt < new Date()) {
      res.status(400).json({ error: "Invalid or expired verification link. Request a new one." });
      return;
    }
    await db
      .update(users)
      .set({
        emailVerifiedAt: new Date(),
        emailVerificationToken: null,
        emailVerificationExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, row.id));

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
        emailVerified: true,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Verification token required" });
      return;
    }
    next(err);
  }
});

authRouter.post("/resend-verification", limitByIp("resend-verify", 10, 3600), async (req, res, next) => {
  try {
    if (!(await passTurnstile(req, res))) return;
    const email = z.string().email().parse(req.body.email).toLowerCase();
    // At most 3 verification emails per address per hour (silently capped).
    if (await hit(`resend-verify:email:${email}`, 3, 3600)) {
      const row = await db.query.users.findFirst({ where: eq(users.email, email) });
      if (row && !row.emailVerifiedAt && verificationActive(req)) {
        await sendVerificationEmail(req, row);
      }
    }
    // Always succeed to avoid account enumeration.
    res.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Valid email required" });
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
    if (!(await passTurnstile(req, res))) return;
    const email = z.string().email().parse(req.body.email).toLowerCase();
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
        password: z.string().min(8).max(128),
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
