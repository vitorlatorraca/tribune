import type { Request, Response, NextFunction } from "express";
import { z } from "zod";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** router.param handler: a malformed id is a 404, not a Postgres 500. */
export function uuidParam(_req: Request, res: Response, next: NextFunction, value: string) {
  if (UUID_RE.test(value)) return next();
  res.status(404).json({ error: "Not found" });
}

/** Hosts we serve images from. Extend with IMAGE_HOSTS (comma separated). */
const DEFAULT_IMAGE_HOSTS = [
  "res.cloudinary.com",
  "images.unsplash.com",
  "media.api-sports.io",
  "crests.football-data.org",
  "resources.premierleague.com",
];

function imageHosts() {
  const extra = (process.env.IMAGE_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_IMAGE_HOSTS, ...extra]);
}

/** https URL on an allowed image host (no tracking pixels or http content). */
export const imageUrlSchema = z
  .string()
  .url()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && imageHosts().has(url.hostname.toLowerCase());
    } catch {
      return false;
    }
  }, "Image must be an https URL from an allowed host");

/** https-only link (for things like a portfolio URL). */
export const httpsUrlSchema = z
  .string()
  .url()
  .max(2048)
  .refine((value) => value.startsWith("https://"), "URL must use https");

export const pageLimitSchema = z.coerce.number().int().min(1).max(50).catch(20);

/**
 * Body for a Zod validation failure: `error` is always a human-readable
 * string (the first problem), `fields` keeps the per-field detail.
 * Returning the flattened object as `error` made the client render
 * "[object Object]".
 */
export function validationErrorBody(err: z.ZodError) {
  const flat = err.flatten();
  const firstField = Object.values(flat.fieldErrors).flat()[0];
  return {
    error: firstField ?? flat.formErrors[0] ?? "Check the highlighted fields and try again.",
    fields: flat.fieldErrors,
  };
}
