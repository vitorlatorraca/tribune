import type { Request } from "express";
import { pool } from "../db/index.js";

/** Issue a fresh session id on login/signup (prevents session fixation). */
export function establishSession(req: Request, userId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

/** Sign a user out of every device (used after a password reset). */
export async function destroyUserSessions(userId: string) {
  try {
    await pool.query(`DELETE FROM "session" WHERE sess->>'userId' = $1`, [userId]);
  } catch (err) {
    // The session table only exists when the Postgres store is in use.
    console.warn("Could not clear sessions for user", userId, err);
  }
}
