import { requireEnv } from "../lib/env.js";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

const connectionString =
  requireEnv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/tribune");

// Each serverless instance keeps its own pool, so keep it small and let idle
// connections go. Use Neon's pooled connection string (the default DATABASE_URL).
export const pool = new pg.Pool({
  connectionString,
  max: Number(process.env.PG_POOL_MAX ?? (process.env.VERCEL ? 3 : 10)),
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
});
export const db = drizzle(pool, { schema });
export { schema };
