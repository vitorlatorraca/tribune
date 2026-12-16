import { api, ApiError } from "@/api/client";
import { Crest } from "@/components/Crest";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { Button } from "@/components/ui/button";
import {
  clubWindows,
  dealKind,
  DEFAULT_FILTERS,
  filterTransfers,
  formatMoneyM,
  fromSlugOf,
  parseFee,
  sortTransfers,
  STATUS_LABEL,
  statusBucket,
  toSlugOf,
  windowSummary,
  type DealFilter,
  type DirectionFilter,
  type FeeFilter,
  type SortKey,
  type StatusFilter,
  type TransferFilters,
} from "@/lib/transfers";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";
import { useCommunityStore } from "@/stores/community";
import type { TransferDto, TransferStatus } from "@tribune/shared";
import { PL_TEAMS } from "@tribune/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  Info,
  RotateCcw,
  Search,
  TrendingUp,
  TriangleAlert,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Vai e Vem — the complete transfer-window board.
 *
 * Arrivals and departures, rumours to done deals, filterable by status,
 * direction, club, deal type and fee, searchable and sortable, with the
 * filters mirrored in the URL so a view can be shared. Data comes from
 * /api/transfers; demo mode uses the bundled sample board and says so.
 * Fees are only ever shown as numbers when the source states one.
 */

const PAGE_SIZE = 30;

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "rumour", label: "Rumours" },
  { key: "negotiating", label: "Negotiating" },
  { key: "done", label: "Confirmed & done" },
  { key: "collapsed", label: "Collapsed" },
];

const DIRECTION_TABS: { key: DirectionFilter; label: string }[] = [
  { key: "all", label: "Ins & outs" },
  { key: "in", label: "Arrivals" },
  { key: "out", label: "Departures" },
];

const DEAL_OPTIONS: { key: DealFilter; label: string }[] = [
  { key: "all", label: "Any deal" },
  { key: "permanent", label: "Permanent" },
  { key: "loan", label: "Loan" },
  { key: "free", label: "Free" },
  { key: "other", label: "Swap / other" },
];

const FEE_OPTIONS: { key: FeeFilter; label: string }[] = [
  { key: "all", label: "Any fee" },
  { key: "known", label: "Fee known" },
  { key: "under10", label: "Under £10m" },
  { key: "10to30", label: "£10m – £30m" },
  { key: "over30", label: "£30m+" },
  { key: "noFee", label: "Loan / free / undisclosed" },
];

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "latest", label: "Latest update" },
  { key: "feeDesc", label: "Fee: high to low" },
  { key: "feeAsc", label: "Fee: low to high" },
  { key: "votes", label: "Most voted" },
  { key: "player", label: "Player A–Z" },
];

function statusBadgeClass(status: TransferStatus): string {
  const bucket = statusBucket(status);
  if (bucket === "negotiating") return "bg-ink text-white";
  if (bucket === "done") return "bg-pitch text-white";
  if (bucket === "collapsed") return "bg-attention/15 text-attention";
  return "bg-[#e8eaed] text-ink";
}

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function feeDisplay(t: TransferDto): { text: string; muted: boolean } {
  const fee = parseFee(t.feeLabel);
  if (fee.kind === "fee" && fee.amountM !== null)
    return { text: formatMoneyM(fee.amountM, fee.currency ?? "£"), muted: false };
  if (fee.kind === "loan") return { text: "Loan", muted: true };
  if (fee.kind === "free") return { text: "Free", muted: true };
  if (fee.kind === "undisclosed") return { text: "Undisclosed", muted: true };
  return { text: t.feeLabel?.trim() || "Fee n/d", muted: true };
}

function ClubChip({
  slug,
  name,
}: {
  slug: string | null;
  name: string | null;
}) {
  if (!name) return <span className="text-sm text-muted">TBD</span>;
  const short = PL_TEAMS.find((t) => t.slug === slug)?.shortName;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium" title={name}>
      {slug ? <Crest slug={slug} name={name} size={20} /> : null}
      <span className="max-w-[10rem] truncate">{short ?? name}</span>
    </span>
  );
}

function TransferCard({
  transfer,
  onVote,
  votePending,
}: {
  transfer: TransferDto;
  onVote: (vote: "sell" | "buy") => void;
  votePending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const fee = feeDisplay(transfer);
  const total = transfer.sellVotes + transfer.buyVotes || 1;
  const buyPct = Math.round((transfer.buyVotes / total) * 100);
  const arrival = transfer.direction === "in";

  return (
    <article className="rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex gap-3 sm:gap-4">
        <PlayerPhoto
          name={transfer.playerName}
          apiFootballId={transfer.apiFootballId}
          size={56}
          rounded="xl"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                statusBadgeClass(transfer.status),
              )}
            >
              {STATUS_LABEL[transfer.status]}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                arrival ? "bg-pitch/10 text-pitch" : "bg-attention/10 text-attention",
              )}
              title={
                arrival
                  ? `Arrival at ${transfer.team.name}`
                  : `Departure from ${transfer.team.name}`
              }
            >
              {arrival ? (
                <ArrowDownLeft className="h-3 w-3" />
              ) : (
                <ArrowUpRight className="h-3 w-3" />
              )}
              {arrival ? "In" : "Out"} · {transfer.team.shortName}
            </span>
            {transfer.position && (
              <span className="text-xs font-semibold text-muted">{transfer.position}</span>
            )}
            <span className="text-xs capitalize text-muted">{dealKind(transfer)}</span>
          </div>

          <h3 className="mt-1.5 text-lg font-bold leading-tight text-ink sm:text-xl">
            {transfer.playerName}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-muted">
            <ClubChip slug={fromSlugOf(transfer)} name={transfer.fromClub} />
            <span className="font-bold text-attention">→</span>
            <ClubChip slug={toSlugOf(transfer)} name={transfer.toClub} />
            <span
              className={cn(
                "ml-auto text-base font-extrabold tabular-nums",
                fee.muted ? "text-sm font-semibold text-muted" : "text-ink",
              )}
            >
              {fee.text}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              {relativeTime(transfer.updatedAt ?? transfer.createdAt)}
              {transfer.reporterName ? ` · ${transfer.reporterName}` : ""}
            </p>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
            >
              details & votes
              <ChevronDown className={cn("h-3.5 w-3.5 transition", open && "rotate-180")} />
            </button>
          </div>

          {open && (
            <div className="mt-4 border-t border-black/[0.05] pt-4">
              {transfer.summary && (
                <p className="mb-3 text-sm leading-relaxed text-ink/90">{transfer.summary}</p>
              )}
              <div className="mb-2 flex justify-between text-xs text-muted">
                <span>Sell {100 - buyPct}%</span>
                <span>Buy {buyPct}%</span>
              </div>
              <div className="flex h-2 overflow-hidden rounded-full bg-[#eef0f3]">
                <div className="bg-attention" style={{ width: `${100 - buyPct}%` }} />
                <div className="bg-pitch" style={{ width: `${buyPct}%` }} />
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  variant={transfer.myVote === "sell" ? "primary" : "secondary"}
                  className={cn(
                    "flex-1",
                    transfer.myVote === "sell" && "bg-attention hover:opacity-90",
                  )}
                  disabled={votePending}
                  onClick={() => onVote("sell")}
                >
                  Sell ({transfer.sellVotes})
                </Button>
                <Button
                  variant={transfer.myVote === "buy" ? "primary" : "secondary"}
                  className={cn(
                    "flex-1",
                    transfer.myVote === "buy" && "bg-pitch hover:opacity-90",
                  )}
                  disabled={votePending}
                  onClick={() => onVote("buy")}
                >
                  Buy ({transfer.buyVotes})
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function filtersFromParams(params: URLSearchParams): TransferFilters {
  const pick = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
    const value = params.get(key);
    return value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
  };
  const club = params.get("club");
  return {
    status: pick("status", STATUS_TABS.map((t) => t.key), DEFAULT_FILTERS.status),
    direction: pick("dir", DIRECTION_TABS.map((t) => t.key), DEFAULT_FILTERS.direction),
    club:
      club && PL_TEAMS.some((t) => t.slug === club) ? club : DEFAULT_FILTERS.club,
    deal: pick("deal", DEAL_OPTIONS.map((o) => o.key), DEFAULT_FILTERS.deal),
    fee: pick("fee", FEE_OPTIONS.map((o) => o.key), DEFAULT_FILTERS.fee),
    query: params.get("q") ?? "",
    sort: pick("sort", SORT_OPTIONS.map((o) => o.key), DEFAULT_FILTERS.sort),
  };
}

function paramsFromFilters(filters: TransferFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.status !== DEFAULT_FILTERS.status) params.set("status", filters.status);
  if (filters.direction !== DEFAULT_FILTERS.direction) params.set("dir", filters.direction);
  if (filters.club !== DEFAULT_FILTERS.club) params.set("club", filters.club);
  if (filters.deal !== DEFAULT_FILTERS.deal) params.set("deal", filters.deal);
  if (filters.fee !== DEFAULT_FILTERS.fee) params.set("fee", filters.fee);
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set("sort", filters.sort);
  return params;
}

const selectClass =
  "rounded-xl border border-black/[0.08] bg-white px-3 py-2.5 text-sm font-medium text-ink outline-none focus:ring-2 focus:ring-floodlight/15";

function TransfersBoard({ teamSlug }: { teamSlug?: string }) {
  const demoMode = useAuthStore((s) => s.demoMode);
  const demoTransfers = useCommunityStore((s) => s.transfers);
  const voteTransfer = useCommunityStore((s) => s.voteTransfer);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [visible, setVisible] = useState(PAGE_SIZE);

  const filters = useMemo(() => {
    const fromUrl = filtersFromParams(searchParams);
    // On the My Club board the club is fixed by the route, not the URL.
    return teamSlug ? { ...fromUrl, club: teamSlug } : fromUrl;
  }, [searchParams, teamSlug]);

  const updateFilters = (patch: Partial<TransferFilters>) => {
    const next = { ...filters, ...patch };
    if (teamSlug) next.club = teamSlug;
    setSearchParams(paramsFromFilters(next), { replace: true });
  };

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [searchParams]);

  const query = useQuery({
    queryKey: ["transfers", teamSlug ?? "all"],
    queryFn: () => api.transfers(teamSlug),
    enabled: !demoMode,
    retry: false,
  });

  const items = useMemo<TransferDto[]>(() => {
    if (demoMode) {
      return teamSlug
        ? demoTransfers.filter((t) => t.team.slug === teamSlug)
        : demoTransfers;
    }
    return query.data?.transfers ?? [];
  }, [demoMode, demoTransfers, teamSlug, query.data]);

  const summary = useMemo(() => windowSummary(items), [items]);
  const clubs = useMemo(() => clubWindows(items), [items]);

  const statusCounts = useMemo(() => {
    const base: Record<StatusFilter, number> = {
      all: items.length,
      rumour: 0,
      negotiating: 0,
      done: 0,
      collapsed: 0,
    };
    for (const t of items) base[statusBucket(t.status)] += 1;
    return base;
  }, [items]);

  const filtered = useMemo(
    () => sortTransfers(filterTransfers(items, filters), filters.sort),
    [items, filters],
  );

  const mostVoted = useMemo(
    () =>
      [...items]
        .map((t) => ({ t, votes: t.sellVotes + t.buyVotes }))
        .filter((m) => m.votes > 0)
        .sort((a, b) => b.votes - a.votes)
        .slice(0, 5),
    [items],
  );

  const biggestDeals = useMemo(
    () =>
      sortTransfers(
        items.filter(
          (t) => statusBucket(t.status) === "done" && parseFee(t.feeLabel).kind === "fee",
        ),
        "feeDesc",
      ).slice(0, 5),
    [items],
  );

  const voteMutation = useMutation({
    mutationFn: ({ id, vote }: { id: string; vote: "sell" | "buy" }) =>
      api.voteTransfer(id, vote),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["transfers"] }),
  });

  function onVote(id: string, vote: "sell" | "buy") {
    if (demoMode) voteTransfer(id, vote);
    else voteMutation.mutate({ id, vote });
  }

  const hasActiveFilters =
    paramsFromFilters({ ...filters, club: teamSlug ?? filters.club }).toString() !== "" &&
    !(
      teamSlug &&
      paramsFromFilters({ ...filters, club: DEFAULT_FILTERS.club }).toString() === ""
    );

  if (!demoMode && query.isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-2xl border border-black/[0.06] bg-white"
          />
        ))}
        <p className="text-sm text-muted">Loading the transfer window…</p>
      </div>
    );
  }

  if (!demoMode && query.isError) {
    const message =
      query.error instanceof ApiError
        ? query.error.message
        : "We could not reach the transfer board.";
    return (
      <div className="rounded-2xl border border-attention/25 bg-white px-5 py-10 text-center">
        <TriangleAlert className="mx-auto h-6 w-6 text-attention" />
        <p className="mt-2 font-semibold">The Vai e Vem board did not load</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">{message}</p>
        <Button className="mt-4" onClick={() => query.refetch()}>
          <RotateCcw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {demoMode && (
        <p className="flex items-start gap-2 rounded-xl border border-chalk/50 bg-chalk/10 px-3.5 py-2.5 text-xs text-ink/80">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Demo mode: this is the bundled sample board, not live transfer news.
          Sign in to see the real window.
        </p>
      )}

      <section
        aria-label="Window summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {[
          { label: "Moves tracked", value: String(summary.total) },
          { label: "Confirmed & done", value: String(summary.done) },
          { label: "Rumours & talks", value: String(summary.rumours + summary.negotiating) },
          { label: "Arrivals", value: String(summary.arrivals) },
          { label: "Departures", value: String(summary.departures) },
          {
            label: "Known fees (done)",
            value: formatMoneyM(summary.knownSpendM),
            hint: "Undisclosed fees excluded",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-black/[0.06] bg-white px-4 py-3 shadow-sm"
          >
            <p className="text-xl font-extrabold tabular-nums text-ink">{stat.value}</p>
            <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              {stat.label}
            </p>
            {stat.hint && <p className="text-[11px] text-muted">{stat.hint}</p>}
          </div>
        ))}
      </section>

      {summary.biggest && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-black/[0.06] bg-white px-3.5 py-2.5 text-xs shadow-sm">
          <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wide text-attention">
            <TrendingUp className="h-3.5 w-3.5" /> Biggest done deal
          </span>
          <PlayerPhoto
            name={summary.biggest.playerName}
            apiFootballId={summary.biggest.apiFootballId}
            size={28}
            rounded="lg"
          />
          <span className="font-semibold text-ink">{summary.biggest.playerName}</span>
          <span className="text-muted">
            {summary.biggest.fromClub ?? "TBD"} → {summary.biggest.toClub ?? "TBD"}
          </span>
          <span className="font-extrabold text-ink">{feeDisplay(summary.biggest).text}</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-5">
        <div className="min-w-0 space-y-3">
          <div className="flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Status">
            {STATUS_TABS.map((tab) => {
              const active = filters.status === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => updateFilters({ status: tab.key })}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition",
                    active
                      ? "bg-ink text-white"
                      : "bg-white text-muted ring-1 ring-black/[0.08] hover:text-ink",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "tabular-nums text-xs",
                      active ? "text-white/70" : "text-muted",
                    )}
                  >
                    {statusCounts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <div
              className="inline-flex rounded-xl bg-white p-1 ring-1 ring-black/[0.08]"
              role="group"
              aria-label="Direction"
            >
              {DIRECTION_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={filters.direction === tab.key}
                  onClick={() => updateFilters({ direction: tab.key })}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                    filters.direction === tab.key
                      ? "bg-ink text-white"
                      : "text-muted hover:text-ink",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {!teamSlug && (
              <label className="sr-only" htmlFor="vaivem-club">
                Club
              </label>
            )}
            {!teamSlug && (
              <select
                id="vaivem-club"
                className={selectClass}
                value={filters.club}
                onChange={(e) => updateFilters({ club: e.target.value })}
              >
                <option value="all">All clubs</option>
                {PL_TEAMS.map((team) => (
                  <option key={team.slug} value={team.slug}>
                    {team.name}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Deal type"
              className={selectClass}
              value={filters.deal}
              onChange={(e) => updateFilters({ deal: e.target.value as DealFilter })}
            >
              {DEAL_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Fee"
              className={selectClass}
              value={filters.fee}
              onChange={(e) => updateFilters({ fee: e.target.value as FeeFilter })}
            >
              {FEE_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort"
              className={selectClass}
              value={filters.sort}
              onChange={(e) => updateFilters({ sort: e.target.value as SortKey })}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <label className="relative block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={filters.query}
              onChange={(e) => updateFilters({ query: e.target.value })}
              placeholder="Search player, club or reporter…"
              className="w-full rounded-xl border border-black/[0.06] bg-white py-3 pl-10 pr-10 text-sm outline-none placeholder:text-muted focus:ring-2 focus:ring-floodlight/15"
            />
            {filters.query && (
              <button
                type="button"
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                onClick={() => updateFilters({ query: "" })}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          <div className="flex items-center justify-between text-xs text-muted">
            <p aria-live="polite">
              {filtered.length} {filtered.length === 1 ? "move" : "moves"}
              {filters.club !== "all" &&
                ` involving ${PL_TEAMS.find((t) => t.slug === filters.club)?.name ?? filters.club}`}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="font-semibold text-attention hover:underline"
                onClick={() =>
                  setSearchParams(new URLSearchParams(), { replace: true })
                }
              >
                Clear all filters
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/10 bg-white px-5 py-10 text-center">
              <p className="font-semibold">No transfers on the board yet</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                The window board is empty right now — nothing has been published
                here yet. Check back when the first rumours and done deals land.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/10 bg-white px-5 py-10 text-center">
              <p className="font-semibold">No moves match those filters</p>
              <p className="mt-1 text-sm text-muted">
                Try another club, status or fee range.
              </p>
              <Button
                variant="secondary"
                className="mt-4"
                onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}
              >
                Clear all filters
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {filtered.slice(0, visible).map((t) => (
                  <TransferCard
                    key={t.id}
                    transfer={t}
                    votePending={voteMutation.isPending}
                    onVote={(v) => onVote(t.id, v)}
                  />
                ))}
              </div>
              {visible < filtered.length && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                >
                  Show more ({filtered.length - visible} remaining)
                </Button>
              )}
            </>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[74px] lg:self-start">
          <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
            <div className="border-b border-black/[0.05] px-4 py-3">
              <h3 className="text-sm font-bold uppercase tracking-wide">
                Club by club
              </h3>
              <p className="mt-0.5 text-[11px] text-muted">
                Done deals only in the money columns; undisclosed fees excluded.
                {!teamSlug && " Tap a club to filter."}
              </p>
            </div>
            {clubs.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">No club activity yet</p>
            ) : (
              <ul className="max-h-[26rem] divide-y divide-black/[0.04] overflow-y-auto">
                {clubs.map((row) => {
                  const team = PL_TEAMS.find((t) => t.slug === row.slug)!;
                  const net = row.receivedM - row.spendM;
                  const active = filters.club === row.slug;
                  const content = (
                    <>
                      <Crest slug={row.slug} name={team.name} size={22} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {team.name}
                        </span>
                        <span className="block text-[11px] text-muted">
                          {row.arrivals} in · {row.departures} out
                          {row.unpriced > 0 && ` · ${row.unpriced} undisclosed`}
                        </span>
                      </span>
                      <span className="text-right text-[11px] leading-tight">
                        <span className="block tabular-nums text-muted">
                          spent {formatMoneyM(row.spendM)}
                        </span>
                        <span className="block tabular-nums text-muted">
                          received {formatMoneyM(row.receivedM)}
                        </span>
                        <span
                          className={cn(
                            "block font-bold tabular-nums",
                            net > 0 ? "text-pitch" : net < 0 ? "text-attention" : "text-muted",
                          )}
                        >
                          net {net > 0 ? "+" : net < 0 ? "−" : ""}
                          {formatMoneyM(Math.abs(net))}
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={row.slug}>
                      {teamSlug ? (
                        <div className="flex items-center gap-3 px-4 py-2.5">{content}</div>
                      ) : (
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            updateFilters({ club: active ? "all" : row.slug })
                          }
                          className={cn(
                            "flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-black/[0.02]",
                            active && "bg-floodlight/[0.06]",
                          )}
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
            <div className="border-b border-black/[0.05] px-4 py-3">
              <h3 className="text-sm font-bold uppercase tracking-wide">Biggest done deals</h3>
            </div>
            {biggestDeals.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">
                No priced done deals yet
              </p>
            ) : (
              <ol className="divide-y divide-black/[0.04]">
                {biggestDeals.map((t, i) => (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="w-4 text-xs font-bold text-muted">{i + 1}</span>
                    <PlayerPhoto
                      name={t.playerName}
                      apiFootballId={t.apiFootballId}
                      size={28}
                      rounded="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{t.playerName}</p>
                      <p className="truncate text-[11px] text-muted">
                        {t.fromClub ?? "TBD"} → {t.toClub ?? "TBD"}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold tabular-nums">
                      {feeDisplay(t).text}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
            <div className="border-b border-black/[0.05] px-4 py-3">
              <h3 className="text-sm font-bold uppercase tracking-wide">Most voted</h3>
            </div>
            {mostVoted.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">No votes yet</p>
            ) : (
              <ol className="divide-y divide-black/[0.04]">
                {mostVoted.map(({ t, votes }, i) => (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="w-4 text-xs font-bold text-muted">{i + 1}</span>
                    <PlayerPhoto
                      name={t.playerName}
                      apiFootballId={t.apiFootballId}
                      size={28}
                      rounded="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{t.playerName}</p>
                      <p className="text-[11px] text-muted">{STATUS_LABEL[t.status]}</p>
                    </div>
                    <span className="text-xs font-bold tabular-nums text-muted">{votes}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

export function TransfersPage() {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-[#f3f4f6] p-4 sm:p-5">
      <h1 className="text-xl font-bold tracking-tight">Vai e Vem — transfer window</h1>
      <p className="mt-1 text-sm text-muted">
        Every arrival and departure: rumours, talks, confirmed and done deals,
        with fees and club-by-club spend. Filter it your way and vote with the
        terrace.
      </p>
      <div className="mt-4">
        <TransfersBoard />
      </div>
    </div>
  );
}

export function MyClubTransfersPage() {
  const teamSlug = useAuthStore((s) => s.user?.teamSlug) ?? "arsenal";
  const team = PL_TEAMS.find((t) => t.slug === teamSlug);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold tracking-tight">
          Vai e Vem{team ? ` — ${team.name}` : ""}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Arrivals, departures, rumours and fees for your club.
        </p>
      </div>
      <TransfersBoard teamSlug={teamSlug} />
    </div>
  );
}
