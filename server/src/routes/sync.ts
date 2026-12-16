import { Router, type RequestHandler } from "express";
import { syncAll, syncIfConfigured } from "../sync/football-sync.js";
import { getApiFootballKey } from "../lib/api-football.js";

export const syncRouter = Router();

function authorizeCron(req: { headers: Record<string, string | string[] | undefined> }) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return !process.env.VERCEL_ENV && process.env.NODE_ENV !== "production";
  const auth = req.headers.authorization;
  return auth === `Bearer ${secret}`;
}

// O Vercel Cron chama a rota com GET e envia "Authorization: Bearer <CRON_SECRET>".
// Mantemos o POST para disparos manuais (ex.: curl ou scripts).
const runFootballSync: RequestHandler = async (req, res) => {
  if (!authorizeCron(req)) {
    res.status(401).json({ error: "Unauthorised" });
    return;
  }

  if (!getApiFootballKey()) {
    res.status(503).json({ error: "API_FOOTBALL_KEY not configured" });
    return;
  }

  try {
    const result = await syncAll();
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error(err);
    // Details stay in the logs; the response doesn't expose internals.
    res.status(500).json({ error: "Sync failed" });
  }
};

syncRouter.get("/football", runFootballSync);
syncRouter.post("/football", runFootballSync);

syncRouter.get("/status", (req, res) => {
  if (!authorizeCron(req)) {
    res.status(401).json({ error: "Unauthorised" });
    return;
  }
  res.json({
    apiFootballConfigured: Boolean(getApiFootballKey()),
    season: Number(process.env.API_FOOTBALL_SEASON ?? 2026),
  });
});

export { syncIfConfigured };
