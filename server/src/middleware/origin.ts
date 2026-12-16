import type { Request, Response, NextFunction } from "express";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF guard: browsers always send an Origin header on cross-site and
 * same-site POST/PUT/PATCH/DELETE requests. Reject state-changing requests
 * whose Origin is neither this site nor CLIENT_ORIGIN. Requests without an
 * Origin (curl, server-to-server, Vercel Cron) are not browser-driven and
 * still need their own auth (session or CRON_SECRET).
 */
export function requireSameOrigin(req: Request, res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.get("origin");
  if (!origin) return next();

  const allowed = new Set<string>();
  const host = req.get("host");
  if (host) allowed.add(`${req.protocol}://${host}`);
  if (process.env.CLIENT_ORIGIN) allowed.add(process.env.CLIENT_ORIGIN.replace(/\/$/, ""));

  if (!allowed.has(origin)) {
    res.status(403).json({ error: "Forbidden origin" });
    return;
  }
  next();
}
