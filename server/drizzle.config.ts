import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";
import path from "node:path";

// drizzle-kit loads this file as CommonJS, so import.meta isn't available.
// npm workspaces run it from the server folder; the .env lives at the repo root.
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/tribune",
  },
});
