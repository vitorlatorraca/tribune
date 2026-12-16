import type { TransferDto, TransferStatus } from "@tribune/shared";
import { PL_TEAMS } from "@tribune/shared";

/**
 * Vai e Vem (transfer window) — pure logic for the transfers board.
 *
 * Honesty rules baked in here:
 * - A fee is only a number when the label actually carries one ("£85m").
 *   "loan" / "free" / "undisclosed" / "swap" never become invented money.
 * - Club spend/received totals only count confirmed/done deals with a known
 *   fee; rumoured fees are asking prices, not money spent.
 */

export type StatusBucket = "rumour" | "negotiating" | "done" | "collapsed";
export type StatusFilter = "all" | StatusBucket;
export type DirectionFilter = "all" | "in" | "out";
export type DealFilter = "all" | "permanent" | "loan" | "free" | "other";
export type FeeFilter = "all" | "known" | "under10" | "10to30" | "over30" | "noFee";
export type SortKey = "latest" | "feeDesc" | "feeAsc" | "votes" | "player";

export interface TransferFilters {
  status: StatusFilter;
  direction: DirectionFilter;
  /** PL club slug, or "all". Matches the board team or either side of the deal. */
  club: string;
  deal: DealFilter;
  fee: FeeFilter;
  query: string;
  sort: SortKey;
}

export const DEFAULT_FILTERS: TransferFilters = {
  status: "all",
  direction: "all",
  club: "all",
  deal: "all",
  fee: "all",
  query: "",
  sort: "latest",
};

export function statusBucket(status: TransferStatus): StatusBucket {
  if (status === "rumour") return "rumour";
  if (status === "close" || status === "agreed") return "negotiating";
  if (status === "confirmed" || status === "done") return "done";
  return "collapsed";
}

/** Precise label per status — "agreed" is not the same news as "close". */
export const STATUS_LABEL: Record<TransferStatus, string> = {
  rumour: "Rumour",
  close: "Close",
  agreed: "Agreed",
  confirmed: "Confirmed",
  done: "Done deal",
  rejected: "Collapsed",
};

export type FeeKind = "fee" | "loan" | "free" | "undisclosed" | "other" | "unknown";

export interface ParsedFee {
  kind: FeeKind;
  /** Amount in millions of the label's currency, when the label states one. */
  amountM: number | null;
  currency: string | null;
}

const FEE_RE = /([£€$])\s?([\d]+(?:[.,]\d+)?)\s*(bn|m|k)?/i;

export function parseFee(label: string | null | undefined): ParsedFee {
  if (!label || !label.trim()) return { kind: "unknown", amountM: null, currency: null };
  const text = label.trim().toLowerCase();
  if (text.includes("loan")) return { kind: "loan", amountM: null, currency: null };
  if (text === "free" || text.includes("free transfer") || text.includes("released"))
    return { kind: "free", amountM: 0, currency: null };
  if (text.includes("undisclosed")) return { kind: "undisclosed", amountM: null, currency: null };
  const match = FEE_RE.exec(label);
  if (match) {
    const value = Number.parseFloat(match[2]!.replace(",", "."));
    const unit = (match[3] ?? "m").toLowerCase();
    const amountM = unit === "bn" ? value * 1000 : unit === "k" ? value / 1000 : value;
    return { kind: "fee", amountM, currency: match[1]! };
  }
  // swap, compensation, "fee n/d", anything else we cannot price honestly.
  return { kind: "other", amountM: null, currency: null };
}

export function dealKind(t: TransferDto): Exclude<DealFilter, "all"> {
  const declared = t.dealType?.trim().toLowerCase();
  if (declared === "loan") return "loan";
  if (declared === "free") return "free";
  if (declared === "permanent") return "permanent";
  const fee = parseFee(t.feeLabel);
  if (fee.kind === "loan") return "loan";
  if (fee.kind === "free") return "free";
  if (fee.kind === "fee" || fee.kind === "undisclosed") return "permanent";
  return "other";
}

/**
 * Resolve a free-text club name to a PL slug. Longest-name match wins so
 * "Manchester United" never resolves to Manchester City via a shared first
 * word (the old first-word heuristic did exactly that).
 */
export function clubSlugFromName(name: string | null | undefined): string | null {
  if (!name) return null;
  const lower = name.trim().toLowerCase();
  let best: { slug: string; length: number } | null = null;
  for (const team of PL_TEAMS) {
    const candidates = [team.name.toLowerCase(), team.shortName.toLowerCase()];
    for (const candidate of candidates) {
      if (lower === candidate || lower.includes(candidate)) {
        if (!best || candidate.length > best.length) {
          best = { slug: team.slug, length: candidate.length };
        }
      }
    }
  }
  return best?.slug ?? null;
}

export function fromSlugOf(t: TransferDto): string | null {
  return t.fromSlug ?? clubSlugFromName(t.fromClub);
}

export function toSlugOf(t: TransferDto): string | null {
  return t.toSlug ?? clubSlugFromName(t.toClub);
}

/** Does this deal involve the club (as board team, origin or destination)? */
export function involvesClub(t: TransferDto, slug: string): boolean {
  return t.team.slug === slug || fromSlugOf(t) === slug || toSlugOf(t) === slug;
}

function matchesFee(t: TransferDto, fee: FeeFilter): boolean {
  if (fee === "all") return true;
  const parsed = parseFee(t.feeLabel);
  if (fee === "noFee") return parsed.kind !== "fee";
  if (parsed.kind !== "fee" || parsed.amountM === null) return false;
  if (fee === "known") return true;
  if (fee === "under10") return parsed.amountM < 10;
  if (fee === "10to30") return parsed.amountM >= 10 && parsed.amountM < 30;
  return parsed.amountM >= 30;
}

function matchesQuery(t: TransferDto, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    t.playerName,
    t.fromClub,
    t.toClub,
    t.team.name,
    t.position,
    t.reporterName,
    t.summary,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((word) => haystack.includes(word));
}

export function filterTransfers(
  items: readonly TransferDto[],
  filters: TransferFilters,
): TransferDto[] {
  return items.filter((t) => {
    if (filters.status !== "all" && statusBucket(t.status) !== filters.status) return false;
    if (filters.direction !== "all" && t.direction !== filters.direction) return false;
    if (filters.club !== "all" && !involvesClub(t, filters.club)) return false;
    if (filters.deal !== "all" && dealKind(t) !== filters.deal) return false;
    if (!matchesFee(t, filters.fee)) return false;
    return matchesQuery(t, filters.query);
  });
}

export function sortTransfers(
  items: readonly TransferDto[],
  sort: SortKey,
): TransferDto[] {
  const list = [...items];
  switch (sort) {
    case "feeDesc":
    case "feeAsc": {
      const dir = sort === "feeDesc" ? -1 : 1;
      // Unknown fees always sink to the bottom, in both directions.
      return list.sort((a, b) => {
        const fa = parseFee(a.feeLabel).amountM;
        const fb = parseFee(b.feeLabel).amountM;
        if (fa === null && fb === null) return 0;
        if (fa === null) return 1;
        if (fb === null) return -1;
        return (fa - fb) * dir;
      });
    }
    case "votes":
      return list.sort(
        (a, b) => b.sellVotes + b.buyVotes - (a.sellVotes + a.buyVotes),
      );
    case "player":
      return list.sort((a, b) => a.playerName.localeCompare(b.playerName));
    case "latest":
    default:
      return list.sort(
        (a, b) =>
          new Date(b.updatedAt ?? b.createdAt).getTime() -
          new Date(a.updatedAt ?? a.createdAt).getTime(),
      );
  }
}

export interface ClubWindow {
  slug: string;
  arrivals: number;
  departures: number;
  /** Known fees paid for confirmed/done arrivals, in millions. */
  spendM: number;
  /** Known fees received for confirmed/done departures, in millions. */
  receivedM: number;
  /** Deals whose fee is undisclosed/unknown — excluded from the money above. */
  unpriced: number;
}

/**
 * Club-by-club window summary. Direction is relative to each deal's board
 * team (the club the row belongs to), which is how the seed/API model it.
 */
export function clubWindows(items: readonly TransferDto[]): ClubWindow[] {
  const bySlug = new Map<string, ClubWindow>();
  for (const team of PL_TEAMS) {
    bySlug.set(team.slug, {
      slug: team.slug,
      arrivals: 0,
      departures: 0,
      spendM: 0,
      receivedM: 0,
      unpriced: 0,
    });
  }
  for (const t of items) {
    const row = bySlug.get(t.team.slug);
    if (!row) continue;
    const fee = parseFee(t.feeLabel);
    const settled = statusBucket(t.status) === "done";
    if (t.direction === "in") {
      row.arrivals += 1;
      if (settled && fee.amountM !== null && fee.kind === "fee") row.spendM += fee.amountM;
      else if (settled && fee.kind === "undisclosed") row.unpriced += 1;
    } else {
      row.departures += 1;
      if (settled && fee.amountM !== null && fee.kind === "fee") row.receivedM += fee.amountM;
      else if (settled && fee.kind === "undisclosed") row.unpriced += 1;
    }
  }
  return [...bySlug.values()].filter((r) => r.arrivals + r.departures > 0);
}

export function formatMoneyM(amountM: number, currency = "£"): string {
  if (amountM === 0) return `${currency}0`;
  const rounded = Math.round(amountM * 10) / 10;
  return `${currency}${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}m`;
}

export interface WindowSummary {
  total: number;
  done: number;
  negotiating: number;
  rumours: number;
  collapsed: number;
  arrivals: number;
  departures: number;
  /** Sum of known fees on confirmed/done deals (each deal counted once). */
  knownSpendM: number;
  biggest: TransferDto | null;
}

export function windowSummary(items: readonly TransferDto[]): WindowSummary {
  const summary: WindowSummary = {
    total: items.length,
    done: 0,
    negotiating: 0,
    rumours: 0,
    collapsed: 0,
    arrivals: 0,
    departures: 0,
    knownSpendM: 0,
    biggest: null,
  };
  let biggestFee = -1;
  // The same deal can exist twice (arrival for the buyer, departure for the
  // seller); count its fee once.
  const countedDeals = new Set<string>();
  for (const t of items) {
    const bucket = statusBucket(t.status);
    if (bucket === "done") summary.done += 1;
    else if (bucket === "negotiating") summary.negotiating += 1;
    else if (bucket === "rumour") summary.rumours += 1;
    else summary.collapsed += 1;
    if (t.direction === "in") summary.arrivals += 1;
    else summary.departures += 1;
    const fee = parseFee(t.feeLabel);
    if (bucket === "done" && fee.kind === "fee" && fee.amountM !== null) {
      const dealKey = `${t.playerName}|${t.fromClub ?? ""}|${t.toClub ?? ""}`.toLowerCase();
      if (!countedDeals.has(dealKey)) {
        countedDeals.add(dealKey);
        summary.knownSpendM += fee.amountM;
      }
      if (fee.amountM > biggestFee) {
        biggestFee = fee.amountM;
        summary.biggest = t;
      }
    }
  }
  return summary;
}
