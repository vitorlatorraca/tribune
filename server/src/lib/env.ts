import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Load repo-root .env when running from the server workspace. */
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

/** True on any Vercel deployment (production or preview) or a production build. */
export function isDeployed() {
  return Boolean(process.env.VERCEL_ENV) || process.env.NODE_ENV === "production";
}

/**
 * Reads a required setting. On a deployment a missing value is a hard error
 * (fail fast); locally the given development fallback is used.
 */
export function requireEnv(name: string, localFallback?: string): string {
  const value = process.env[name];
  if (value) return value;
  if (isDeployed() || localFallback === undefined) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return localFallback;
}
