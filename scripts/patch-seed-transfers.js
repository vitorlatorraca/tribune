const fs = require("fs");
const path = "server/src/db/seed.ts";
let s = fs.readFileSync(path, "utf8");
const start = s.indexOf("  // Refresh demo transfer board");
const end = s.indexOf('  const arsenal = bySlug["arsenal"];');
if (start < 0 || end < 0) {
  console.error("markers", start, end);
  process.exit(1);
}
const replacement = `  // Refresh demo transfer board (complete summer 2026 European window)
  await db.delete(transfers);
  const transferSeed = TRANSFER_SEED_2026;
  await db.insert(transfers).values(
    transferSeed
      .map((t) => {
        const team = bySlug[t.teamSlug];
        if (!team) return null;
        return {
          teamId: team.id,
          playerName: t.playerName,
          direction: t.direction,
          status: t.status,
          fromClub: t.fromClub,
          toClub: t.toClub,
          feeLabel: t.feeLabel,
          summary: t.summary,
          buyVotes: t.buyVotes,
          sellVotes: t.sellVotes,
        };
      })
      .filter((v): v is NonNullable<typeof v> => v != null),
  );
  console.log(\`Seeded \${transferSeed.length} transfer rows.\`);

`;
s = s.slice(0, start) + replacement + s.slice(end);
fs.writeFileSync(path, s);
console.log("ok", s.length);
