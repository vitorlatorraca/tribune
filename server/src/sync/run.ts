import "dotenv/config";
import { syncAll, syncIfConfigured } from "./football-sync.js";
import { getApiFootballKey } from "../lib/api-football.js";
import { pool } from "../db/index.js";

async function main() {
  if (!getApiFootballKey()) {
    console.error("API_FOOTBALL_KEY is not set. Add it to .env and retry.");
    process.exit(1);
  }

  console.log("Starting API-Football sync…");
  const result = await syncAll();
  console.log(
    `Done — season ${result.season}: ${result.standings} standings, ${result.fixtures} fixtures (${result.leagues.join(", ")})`,
  );
  await pool.end();
}

main().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});
