import type { Request, Response, NextFunction } from "express";
import { pool } from "../db/index.js";

/**
 * Fixed-window rate limiting stored in Postgres, because serverless
 * functions don't share memory between invocations. The table is created on
 * first use (and by migration 0003), so a deploy before the migration runs
 * keeps working. If the database is unreachable the limiter fails open and
 * logs, so login never breaks because of it.
 */
let tableReady: Promise<void> | null = null;

function ensureTable() {
  tableReady ??= pool
    .query(
      `CREATE TABLE IF NOT EXISTS auth_attempts (
         key text PRIMARY KEY,
         count integer NOT NULL DEFAULT 0,
         window_start timestamptz NOT NULL DEFAULT now()
       )`,
    )
    .then(() => undefined)
    .catch((err) => {
      tableReady = null;
      throw err;
    });
  return tableReady;
}

/** Counts one attempt for `key`; returns true while it is within `max` per window. */
export async function hit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    await ensureTable();
    const { rows } = await pool.query<{ count: number }>(
      `INSERT INTO auth_attempts (key, count, window_start) VALUES ($1, 1, now())
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN auth_attempts.window_start < now() - make_interval(secs => $2)
                      THEN 1 ELSE auth_attempts.count + 1 END,
         window_start = CASE WHEN auth_attempts.window_start < now() - make_interval(secs => $2)
                      THEN now() ELSE auth_attempts.window_start END
       RETURNING count`,
      [key, windowSeconds],
    );
    return rows[0].count <= max;
  } catch (err) {
    console.error("Rate limiter unavailable, allowing request", err);
    return true;
  }
}

export async function clearHits(key: string) {
  try {
    await pool.query(`DELETE FROM auth_attempts WHERE key = $1`, [key]);
  } catch {
    // best effort
  }
}

function clientIp(req: Request) {
  return req.ip ?? "unknown";
}

/** Per-IP limit for a whole route. */
export function limitByIp(scope: string, max: number, windowSeconds: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (await hit(`${scope}:ip:${clientIp(req)}`, max, windowSeconds)) return next();
    res.status(429).json({ error: "Too many attempts. Try again in a few minutes." });
  };
}
