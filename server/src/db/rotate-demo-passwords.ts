/**
 * Gives every seeded demo account a new random password.
 * Run once against any shared/production database that was seeded:
 *   DATABASE_URL=... npm run db:rotate-demo-passwords -w server
 * The new passwords are printed once; nothing is written to disk.
 */
import "../lib/env.js";
import crypto from "node:crypto";
import { inArray } from "drizzle-orm";
import { PERSONAS } from "@tribune/shared";
import { db, pool } from "./index.js";
import { users } from "./schema.js";
import { hashPassword } from "../lib/password.js";

async function main() {
  const handles = Object.values(PERSONAS).map((p) => p.handle);
  const rows = await db
    .select({ id: users.id, email: users.email, handle: users.handle })
    .from(users)
    .where(inArray(users.handle, handles));

  for (const row of rows) {
    const password = crypto.randomBytes(18).toString("base64url");
    await db
      .update(users)
      .set({
        passwordHash: await hashPassword(password),
        resetToken: null,
        resetTokenExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(inArray(users.id, [row.id]));
    console.log(`${row.email} (@${row.handle}): ${password}`);
  }

  // Sign every demo account out everywhere.
  const ids = rows.map((r) => r.id);
  if (ids.length > 0) {
    try {
      await pool.query(`DELETE FROM "session" WHERE sess->>'userId' = ANY($1::text[])`, [ids]);
    } catch (err) {
      console.warn("Could not clear sessions (session table missing?):", err);
    }
  }
  console.log(`Rotated ${rows.length} demo account password(s).`);
  await pool.end();
}

main().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});
