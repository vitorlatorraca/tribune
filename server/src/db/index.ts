import { requireEnv } from "../lib/env.js";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

const connectionString =
  requireEnv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/tribune");

export const pool = new pg.Pool({ connectionString });
export const db = drizzle(pool, { schema });
export { schema };
