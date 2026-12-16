/**
 * Rotates the passwords of every seeded demo/seed account (the personas in
 * @tribune/shared) to fresh random values, clears their reset/verification
 * tokens, and signs them out everywhere. Run this once against any shared
 * or production database that was ever seeded, because the old seed
 * password is public in this repository's history.
 *
 * Safety gates — this script changes real accounts, so it refuses to run
 * unless you say so explicitly:
 *
 *   # 1. See which accounts would be rotated, changing nothing:
 *   DATABASE_URL='<production connection string>' \
 *     npm run db:rotate-demo-passwords -w server -- --dry-run
 *
 *   # 2. Actually rotate (new passwords are printed ONCE; save them in a
 *   #    password manager immediately, they are never written to disk):
 *   DATABASE_URL='<production connection string>' \
 *     CONFIRM_ROTATE_DEMO_PASSWORDS=rotate \
 *     npm run db:rotate-demo-passwords -w server
 *
 * Never commit or paste the production DATABASE_URL anywhere; pass it only
 * through the environment of your own terminal.
 */
import "../lib/env.js";
import crypto from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { PERSONAS } from "@tribune/shared";
import { db, pool } from "./index.js";
import { users } from "./schema.js";
import { hashPassword } from "../lib/password.js";

/** Host + database name only — never credentials. */
function targetLabel() {
  try {
    const url = new URL(process.env.DATABASE_URL ?? "");
    return `${url.hostname}${url.pathname}`;
  } catch {
    return "(DATABASE_URL not set or unparsable)";
  }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const confirmed = process.env.CONFIRM_ROTATE_DEMO_PASSWORDS === "rotate";

  console.log(`Target database: ${targetLabel()}`);
  if (!dryRun && !confirmed) {
    console.error(
      "Refusing to rotate without confirmation.\n" +
        "Preview first:  npm run db:rotate-demo-passwords -w server -- --dry-run\n" +
        "Then run with:  CONFIRM_ROTATE_DEMO_PASSWORDS=rotate npm run db:rotate-demo-passwords -w server",
    );
    await pool.end();
    process.exit(2);
  }

  const handles = Object.values(PERSONAS).map((p) => p.handle);
  const rows = await db
    .select({ id: users.id, email: users.email, handle: users.handle })
    .from(users)
    .where(inArray(users.handle, handles));

  if (rows.length === 0) {
    console.log("No demo/seed accounts found in this database. Nothing to rotate.");
    await pool.end();
    return;
  }

  if (dryRun) {
    console.log(`Dry run — would rotate ${rows.length} account(s), changing nothing:`);
    for (const row of rows) console.log(`  ${row.email} (@${row.handle})`);
    await pool.end();
    return;
  }

  for (const row of rows) {
    const password = crypto.randomBytes(18).toString("base64url");
    await db
      .update(users)
      .set({
        passwordHash: await hashPassword(password),
        resetToken: null,
        resetTokenExpiresAt: null,
        emailVerificationToken: null,
        emailVerificationExpiresAt: null,
        emailVerifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, row.id));
    console.log(`${row.email} (@${row.handle}): ${password}`);
  }

  // Sign every demo account out everywhere.
  const ids = rows.map((r) => r.id);
  try {
    await pool.query(`DELETE FROM "session" WHERE sess->>'userId' = ANY($1::text[])`, [ids]);
  } catch (err) {
    console.warn(
      "Could not clear sessions (session table missing?):",
      err instanceof Error ? err.message : err,
    );
  }
  console.log(
    `Rotated ${rows.length} demo account password(s). Save the passwords above now — they will not be shown again.`,
  );
  await pool.end();
}

main().catch(async (err) => {
  console.error(err instanceof Error ? err.message : err);
  await pool.end();
  process.exit(1);
});
