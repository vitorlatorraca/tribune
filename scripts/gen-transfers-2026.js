const fs = require("fs");
const https = require("https");

const text = fs.readFileSync(
  "C:/Users/vitor/.cursor/projects/c-Users-vitor-OneDrive-Desktop-Tribune/agent-tools/b92dbca2-b06a-4eb5-97d5-583ca303860f.txt",
  "utf8",
);

const clubMeta = {
  Arsenal: { key: "ars", slug: "arsenal", name: "Arsenal", short: "ARS" },
  "Aston Villa": { key: "avl", slug: "aston-villa", name: "Aston Villa", short: "AVL" },
  Bournemouth: { key: "bou", slug: "bournemouth", name: "AFC Bournemouth", short: "BOU" },
  Brentford: { key: "bre", slug: "brentford", name: "Brentford", short: "BRE" },
  Brighton: { key: "bha", slug: "brighton", name: "Brighton & Hove Albion", short: "BHA" },
  Chelsea: { key: "che", slug: "chelsea", name: "Chelsea", short: "CHE" },
  Coventry: { key: "cov", slug: "coventry-city", name: "Coventry City", short: "COV" },
  "Crystal Palace": { key: "cry", slug: "crystal-palace", name: "Crystal Palace", short: "CRY" },
  Everton: { key: "eve", slug: "everton", name: "Everton", short: "EVE" },
  Fulham: { key: "ful", slug: "fulham", name: "Fulham", short: "FUL" },
  Hull: { key: "hul", slug: "hull-city", name: "Hull City", short: "HUL" },
  Ipswich: { key: "ips", slug: "ipswich-town", name: "Ipswich Town", short: "IPS" },
  Leeds: { key: "lee", slug: "leeds-united", name: "Leeds United", short: "LEE" },
  Liverpool: { key: "liv", slug: "liverpool", name: "Liverpool", short: "LIV" },
  "Manchester City": { key: "mci", slug: "manchester-city", name: "Manchester City", short: "MCI" },
  "Manchester United": { key: "mun", slug: "manchester-united", name: "Manchester United", short: "MUN" },
  "Newcastle United": { key: "new", slug: "newcastle-united", name: "Newcastle United", short: "NEW" },
  "Nottingham Forest": { key: "nfo", slug: "nottingham-forest", name: "Nottingham Forest", short: "NFO" },
  Sunderland: { key: "sun", slug: "sunderland", name: "Sunderland", short: "SUN" },
  Tottenham: { key: "tot", slug: "tottenham-hotspur", name: "Tottenham Hotspur", short: "TOT" },
};

function resolveSlug(name) {
  if (!name) return null;
  const n = name.toLowerCase().replace(/\./g, "").trim();
  const map = [
    ["arsenal", "arsenal"],
    ["aston villa", "aston-villa"],
    ["villa", "aston-villa"],
    ["bournemouth", "bournemouth"],
    ["brentford", "brentford"],
    ["brighton", "brighton"],
    ["chelsea", "chelsea"],
    ["coventry", "coventry-city"],
    ["crystal palace", "crystal-palace"],
    ["palace", "crystal-palace"],
    ["everton", "everton"],
    ["fulham", "fulham"],
    ["hull", "hull-city"],
    ["ipswich", "ipswich-town"],
    ["leeds", "leeds-united"],
    ["liverpool", "liverpool"],
    ["man city", "manchester-city"],
    ["manchester city", "manchester-city"],
    ["man utd", "manchester-united"],
    ["man united", "manchester-united"],
    ["manchester united", "manchester-united"],
    ["newcastle", "newcastle-united"],
    ["nottingham forest", "nottingham-forest"],
    ["forest", "nottingham-forest"],
    ["sunderland", "sunderland"],
    ["tottenham", "tottenham-hotspur"],
    ["spurs", "tottenham-hotspur"],
  ];
  for (const [k, v] of map) if (n.includes(k)) return v;
  return null;
}

const clubs = [];
let cur = null;
let mode = null;
for (const raw of text.split(/\n/)) {
  const line = raw.trim();
  if (!line) continue;
  const h = line.match(/^## (.+) transfers$/);
  if (h) {
    cur = { club: h[1], in: [], out: [] };
    clubs.push(cur);
    mode = null;
    continue;
  }
  if (!cur) continue;
  if (line === "In") {
    mode = "in";
    continue;
  }
  if (line === "Out") {
    mode = "out";
    continue;
  }
  if (
    line.startsWith("###") ||
    line.startsWith("- ") ||
    /^(Fees|Check|The summer|Keep up|Wednesday|Share|Also See|Transfer Centre|Papers|New on|See more|Deadline Day)/i.test(
      line,
    )
  )
    continue;
  if (line.startsWith("##")) {
    mode = null;
    continue;
  }
  if (!mode) continue;
  const m = line.match(/^(.+?)-\s+(.+?),\s*(.+)$/) || line.match(/^(.+?)-\s+(.+)$/);
  if (!m) continue;
  cur[mode].push({ player: m[1].trim(), other: m[2].trim(), fee: (m[3] || m[2]).trim(), raw: line });
}

function fetchFpl() {
  return new Promise((resolve, reject) => {
    https
      .get("https://fantasy.premierleague.com/api/bootstrap-static/", (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => resolve(JSON.parse(d)));
      })
      .on("error", reject);
  });
}

function norm(s) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function esc(s) {
  return JSON.stringify(s);
}

(async () => {
  const fpl = await fetchFpl();
  const byNorm = new Map();
  for (const e of fpl.elements) {
    const full = norm(`${e.first_name} ${e.second_name}`);
    const web = norm(e.web_name);
    byNorm.set(full, e.code);
    byNorm.set(web, e.code);
  }

  function opta(name) {
    const n = norm(name);
    if (byNorm.has(n)) return byNorm.get(n);
    const parts = n.split(" ");
    if (parts.length >= 2) {
      const firstLast = `${parts[0]} ${parts[parts.length - 1]}`;
      if (byNorm.has(firstLast)) return byNorm.get(firstLast);
    }
    for (const [k, v] of byNorm) {
      if (k.length > 5 && n.length > 5 && (k.includes(n) || n.includes(k))) return v;
    }
    return null;
  }

  const rows = [];
  let id = 0;
  const day = 86400000;

  function agoFor(idx) {
    return day * (2 + (idx % 75)) + (idx % 24) * 3600000;
  }

  for (const c of clubs) {
    const meta = clubMeta[c.club];
    if (!meta) continue;
    for (const t of c.in) {
      const fee = t.fee;
      const isLoan = /loan/i.test(fee);
      const isFree = /^free$/i.test(fee);
      const code = opta(t.player);
      rows.push({
        id: `tr-26-in-${++id}`,
        playerName: t.player,
        direction: "in",
        status: "done",
        fromClub: t.other || "Unknown",
        toClub: meta.name,
        fromSlug: resolveSlug(t.other),
        toSlug: meta.slug,
        feeLabel: fee,
        dealType: isLoan ? "loan" : isFree ? "free" : "permanent",
        reporterName: "Sky Sports",
        summary: `${t.player} joins ${meta.name} from ${t.other || "TBC"} — ${fee}. Confirmed in the summer 2026 European window.`,
        sellVotes: 40 + ((id * 7) % 200),
        buyVotes: 200 + ((id * 13) % 900),
        apiFootballId: code,
        team: meta.key,
        agoMs: agoFor(id),
      });
    }
    for (const t of c.out) {
      if (/^released$/i.test(t.fee) || /^released$/i.test(t.other)) continue;
      const otherClub = /^(loan|free|undisclosed|released)$/i.test(t.other) ? null : t.other;
      const fee = t.fee;
      const isLoan = /loan/i.test(fee) || /loan/i.test(t.raw);
      const isFree = /^free$/i.test(fee);
      const code = opta(t.player);
      rows.push({
        id: `tr-26-out-${++id}`,
        playerName: t.player,
        direction: "out",
        status: "done",
        fromClub: meta.name,
        toClub: otherClub || "Undisclosed",
        fromSlug: meta.slug,
        toSlug: resolveSlug(otherClub),
        feeLabel: fee,
        dealType: isLoan ? "loan" : isFree ? "free" : "permanent",
        reporterName: "Sky Sports",
        summary: `${t.player} leaves ${meta.name}${otherClub ? ` for ${otherClub}` : ""} — ${fee}. Summer 2026 European window.`,
        sellVotes: 80 + ((id * 5) % 300),
        buyVotes: 100 + ((id * 11) % 500),
        apiFootballId: code,
        team: meta.key,
        agoMs: agoFor(id + 40),
      });
    }
  }

  // Fix known Sky Sports listing quirks (club listed as both sides)
  for (const r of rows) {
    if (r.direction === "in" && r.playerName === "Carlos Baleba" && /man utd|manchester united/i.test(r.fromClub)) {
      r.fromClub = "Brighton & Hove Albion";
      r.fromSlug = "brighton";
      r.summary = `Carlos Baleba joins Manchester United from Brighton & Hove Albion — £70m. Confirmed in the summer 2026 European window.`;
    }
    if (r.direction === "in" && /chlesea/i.test(r.fromClub)) {
      r.fromClub = "Chelsea";
      r.fromSlug = "chelsea";
    }
    // If fromSlug accidentally equals toSlug on an in, blank fromSlug
    if (r.direction === "in" && r.fromSlug && r.toSlug && r.fromSlug === r.toSlug) {
      r.fromSlug = null;
    }
  }
  for (const r of [
    {
      player: "Bradley Barcola",
      direction: "in",
      from: "Paris Saint-Germain",
      to: "Liverpool",
      toSlug: "liverpool",
      fromSlug: null,
      fee: "PSG contract talks",
      team: "liv",
      summary:
        "Post-window. Liverpool interest in Bradley Barcola remains; PSG working on improved terms.",
    },
    {
      player: "Adam Wharton",
      direction: "out",
      from: "Crystal Palace",
      to: "Real Madrid",
      toSlug: null,
      fromSlug: "crystal-palace",
      fee: "2027 watchlist",
      team: "cry",
      summary: "Real Madrid continue to monitor Adam Wharton after the summer window closed.",
    },
  ]) {
    rows.push({
      id: `tr-26-rum-${++id}`,
      playerName: r.player,
      direction: r.direction,
      status: "rumour",
      fromClub: r.from,
      toClub: r.to,
      fromSlug: r.fromSlug,
      toSlug: r.toSlug,
      feeLabel: r.fee,
      dealType: "permanent",
      reporterName: "Tribune Desk",
      summary: r.summary,
      sellVotes: 150,
      buyVotes: 720,
      apiFootballId: opta(r.player),
      team: r.team,
      agoMs: 3600000 * 5,
    });
  }

  console.log("rows", rows.length, "with opta", rows.filter((r) => r.apiFootballId).length);
  console.log(
    "checks",
    rows
      .filter((r) => /Guimaraes|Harwood|Enzo Fernandez|Morgan Rogers|Baleba|Tonali|Konsa/i.test(r.playerName))
      .map((r) => `${r.playerName}|${r.direction}|${r.fromClub}>${r.toClub}|${r.feeLabel}`)
      .join("\n"),
  );

  const teamKeys = [...new Set(rows.map((r) => r.team))];
  const teamsBlock = teamKeys
    .map((k) => {
      const sample = rows.find((r) => r.team === k);
      const meta = Object.values(clubMeta).find((m) => m.key === k);
      return `  ${k}: { id: "t-${k}", slug: "${meta.slug}", name: ${esc(meta.name)}, shortName: "${meta.short}" },`;
    })
    .join("\n");

  const seedLines = rows
    .map((r) => {
      const optaLine =
        r.apiFootballId != null ? `\n    apiFootballId: ${r.apiFootballId},` : "";
      return `  {
    id: ${esc(r.id)},
    playerName: ${esc(r.playerName)},
    direction: ${esc(r.direction)},
    status: ${esc(r.status)},
    fromClub: ${esc(r.fromClub)},
    toClub: ${esc(r.toClub)},
    fromSlug: ${r.fromSlug ? esc(r.fromSlug) : "null"},
    toSlug: ${r.toSlug ? esc(r.toSlug) : "null"},
    feeLabel: ${esc(r.feeLabel)},
    position: "",
    dealType: ${esc(r.dealType)},
    reporterName: ${esc(r.reporterName)},
    summary: ${esc(r.summary)},
    sellVotes: ${r.sellVotes},
    buyVotes: ${r.buyVotes},${optaLine}
    team: ${esc(r.team)},
    agoMs: ${r.agoMs},
  }`;
    })
    .join(",\n");

  const file = `import type { TransferDto } from "@tribune/shared";
import { playerPhotoUrl } from "@/lib/players";

const now = Date.now();

const teams = {
${teamsBlock}
} as const;

type TeamKey = keyof typeof teams;

type SeedTransfer = {
  id: string;
  playerName: string;
  direction: TransferDto["direction"];
  status: TransferDto["status"];
  fromClub: string;
  toClub: string;
  fromSlug: string | null;
  toSlug: string | null;
  feeLabel: string;
  position: string;
  dealType: string;
  reporterName: string;
  summary: string;
  sellVotes: number;
  buyVotes: number;
  apiFootballId?: number;
  team: TeamKey;
  agoMs: number;
};

function row(s: SeedTransfer): TransferDto {
  return {
    id: s.id,
    playerName: s.playerName,
    direction: s.direction,
    status: s.status,
    fromClub: s.fromClub,
    toClub: s.toClub,
    fromSlug: s.fromSlug,
    toSlug: s.toSlug,
    feeLabel: s.feeLabel,
    position: s.position || null,
    dealType: s.dealType,
    reporterName: s.reporterName,
    summary: s.summary,
    sellVotes: s.sellVotes,
    buyVotes: s.buyVotes,
    myVote: null,
    apiFootballId: s.apiFootballId ?? null,
    photoUrl:
      s.apiFootballId != null ? playerPhotoUrl(s.apiFootballId) : playerPhotoUrl(s.playerName),
    team: teams[s.team],
    createdAt: new Date(now - s.agoMs).toISOString(),
  };
}

/**
 * Complete Premier League summer 2026 European window board.
 * Source: Sky Sports Transfer Centre (window closed 1 Sep 2026).
 * Includes all club ins + outs (excluding pure "released").
 */
const SEED: SeedTransfer[] = [
${seedLines}
];

export function seedTransfers(): TransferDto[] {
  return SEED.map(row).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}
`;

  fs.writeFileSync(
    "c:/Users/vitor/OneDrive/Desktop/Tribune/client/src/data/demo-transfers.ts",
    file,
  );
  fs.writeFileSync(
    "c:/Users/vitor/OneDrive/Desktop/Tribune/tmp-transfers-rows.json",
    JSON.stringify({ count: rows.length, rows }),
  );
  console.log("wrote demo-transfers.ts");
})();
