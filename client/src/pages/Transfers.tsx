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
  Info,
  RotateCcw,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

/**
 * Transfers — one transfer-window board, parity with Tribuna's Vai e Vem.
 *
 * Standard pattern: the user's defined club comes FIRST. The board opens on
 * the My club tab showing that club's arrivals and departures, then the
 * whole market, then rumours. KPIs always describe the tab in view and say
 * so; scopes are never added together. Direction is labelled ARRIVES
 * (green) / LEAVES (red), deal type and fee are written out, and the
 * existing Sell/Buy vote is visible on every card. Fees are only numbers
 * when the source states one; undisclosed fees never become invented money.
 */

const PAGE_SIZE = 30;
const NAVY = "#24457E";

type Scope = "my" | "market" | "rumours";

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All statuses" },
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
  { key: "all", label: "Any type" },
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
  return "bg-[#FFF1C7] text-[#7A5800]";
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

function dealLabel(t: TransferDto): string {
  const kind = dealKind(t);
  if (kind === "permanent") return "Permanent";
  if (kind === "loan") return "Loan";
  if (kind === "free") return "Free transfer";
  return "Swap / other";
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
    <span className="inline-flex items-center gap-1.5 text-base font-medium" title={name}>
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
  const fee = feeDisplay(transfer);
  const total = transfer.sellVotes + transfer.buyVotes || 1;
  const buyPct = Math.round((transfer.buyVotes / total) * 100);
  const arrival = transfer.direction === "in";

  return (
    <article
      className={cn(
        "rounded-2xl border border-[#E2DCCF] bg-[#FFFDF8] p-4 shadow-sm sm:p-5",
        arrival ? "border-l-8 border-l-[#0E7A3E]" : "border-l-8 border-l-[#C2412B]",
      )}
    >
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
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-black uppercase tracking-wide",
                arrival ? "bg-[#E3F0E6] text-[#0A5C2F]" : "bg-[#FBE7E2] text-[#9B2C1D]",
              )}
              title={
                arrival
                  ? `Arrival at ${transfer.team.name}`
                  : `Departure from ${transfer.team.name}`
              }
            >
              {arrival ? (
                <ArrowDownLeft className="h-3.5 w-3.5" />
              ) : (
                <ArrowUpRight className="h-3.5 w-3.5" />
              )}
              {arrival ? "Arrives" : "Leaves"} · {transfer.team.shortName}
            </span>
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-black uppercase tracking-wide",
                statusBadgeClass(transfer.status),
              )}
            >
              {STATUS_LABEL[transfer.status]}
            </span>
            {transfer.position && (
              <span className="text-sm font-semibold text-muted">{transfer.position}</span>
            )}
            <span className="text-sm font-semibold text-muted">{dealLabel(transfer)}</span>
            <span className="ml-auto text-sm text-muted">
              {relativeTime(transfer.updatedAt ?? transfer.createdAt)}
              {transfer.reporterName ? ` · ${transfer.reporterName}` : ""}
            </span>
          </div>

          <h3 className="mt-2 text-xl font-bold leading-tight text-ink sm:text-2xl">
            {transfer.playerName}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-muted">
            <ClubChip slug={fromSlugOf(transfer)} name={transfer.fromClub} />
            <span className="font-bold text-attention">→</span>
            <ClubChip slug={toSlugOf(transfer)} name={transfer.toClub} />
            <span className="ml-auto text-right">
              <span
                className={cn(
                  "block text-2xl font-black tabular-nums leading-none",
                  fee.muted ? "text-base font-bold text-muted" : "text-ink",
                )}
              >
                {fee.text}
              </span>
              <span className="text-xs text-muted">{dealLabel(transfer)}</span>
            </span>
          </div>

          {transfer.summary && (
            <p className="mt-3 text-base leading-relaxed text-ink/90">{transfer.summary}</p>
          )}

          <div className="mt-4 border-t border-black/[0.05] pt-3">
            <div className="mb-1.5 flex justify-between text-sm font-semibold text-muted">
              <span>Sell {100 - buyPct}%</span>
              <span>Buy {buyPct}%</span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-[#eef0f3]">
              <div className="bg-attention" style={{ width: `${100 - buyPct}%` }} />
              <div className="bg-pitch" style={{ width: `${buyPct}%` }} />
            </div>
            <div className="mt-2.5 flex gap-2">
              <Button
                variant={transfer.myVote === "sell" ? "primary" : "secondary"}
                className={cn(
                  "flex-1 py-2.5 text-base font-bold",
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
                  "flex-1 py-2.5 text-base font-bold",
                  transfer.myVote === "buy" && "bg-pitch hover:opacity-90",
                )}
                disabled={votePending}
                onClick={() => onVote("buy")}
              >
                Buy ({transfer.buyVotes})
              </Button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

interface BoardState {
  scope: Scope;
  filters: TransferFilters;
  position: string;
}

function stateFromParams(params: URLSearchParams, mySlug: string | null): BoardState {
  const pick = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
    const value = params.get(key);
    return value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
  };
  const club = params.get("club");
  const scopeParam = params.get("scope");
  // My club first by default; an old shared link naming another club opens
  // on the whole market so the link still shows what it promised.
  const scope: Scope =
    scopeParam === "market" || scopeParam === "rumours" || scopeParam === "my"
      ? scopeParam
      : club && club !== "all" && club !== mySlug
        ? "market"
        : "my";
  return {
    scope,
    position: params.get("pos") ?? "all",
    filters: {
      status: pick("status", STATUS_OPTIONS.map((t) => t.key), DEFAULT_FILTERS.status),
      direction: pick("dir", DIRECTION_TABS.map((t) => t.key), DEFAULT_FILTERS.direction),
      club:
        club && PL_TEAMS.some((t) => t.slug === club) ? club : DEFAULT_FILTERS.club,
      deal: pick("deal", DEAL_OPTIONS.map((o) => o.key), DEFAULT_FILTERS.deal),
      fee: pick("fee", FEE_OPTIONS.map((o) => o.key), DEFAULT_FILTERS.fee),
      query: params.get("q") ?? "",
      sort: pick("sort", SORT_OPTIONS.map((o) => o.key), DEFAULT_FILTERS.sort),
    },
  };
}

function paramsFromState(state: BoardState): URLSearchParams {
  const { scope, filters, position } = state;
  const params = new URLSearchParams();
  if (scope !== "my") params.set("scope", scope);
  if (filters.status !== DEFAULT_FILTERS.status) params.set("status", filters.status);
  if (filters.direction !== DEFAULT_FILTERS.direction) params.set("dir", filters.direction);
  if (scope !== "my" && filters.club !== DEFAULT_FILTERS.club)
    params.set("club", filters.club);
  if (filters.deal !== DEFAULT_FILTERS.deal) params.set("deal", filters.deal);
  if (filters.fee !== DEFAULT_FILTERS.fee) params.set("fee", filters.fee);
  if (position !== "all") params.set("pos", position);
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set("sort", filters.sort);
  return params;
}

const selectClass =
  "w-full rounded-xl border border-[#CFC8B8] bg-white px-3 py-3 text-base font-medium text-ink outline-none focus:ring-2 focus:ring-[#24457E]/20";
const labelClass =
  "text-xs font-black uppercase tracking-wider text-muted";

function TransfersBoard() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const mySlug = useAuthStore((s) => s.user?.teamSlug) ?? null;
  const demoTransfers = useCommunityStore((s) => s.transfers);
  const voteTransfer = useCommunityStore((s) => s.voteTransfer);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [visible, setVisible] = useState(PAGE_SIZE);

  const state = useMemo(
    () => stateFromParams(searchParams, mySlug),
    [searchParams, mySlug],
  );
  const { scope, filters, position } = state;
  const myTeam = PL_TEAMS.find((t) => t.slug === mySlug) ?? null;

  const update = (patch: Partial<BoardState>) => {
    setSearchParams(paramsFromState({ ...state, ...patch }), { replace: true });
  };
  const updateFilters = (patch: Partial<TransferFilters>) =>
    update({ filters: { ...filters, ...patch } });

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [searchParams]);

  const marketQuery = useQuery({
    queryKey: ["transfers", "all"],
    queryFn: () => api.transfers(),
    enabled: !demoMode,
    retry: false,
  });
  // The defined club is fetched on its own too, so its arrivals and
  // departures are complete even when the whole-market list is capped.
  const myQuery = useQuery({
    queryKey: ["transfers", mySlug ?? "none"],
    queryFn: () => api.transfers(mySlug ?? undefined),
    enabled: !demoMode && !!mySlug,
    retry: false,
  });

  const marketItems = useMemo<TransferDto[]>(
    () => (demoMode ? demoTransfers : (marketQuery.data?.transfers ?? [])),
    [demoMode, demoTransfers, marketQuery.data],
  );
  const myItems = useMemo<TransferDto[]>(() => {
    if (!mySlug) return [];
    if (demoMode) return demoTransfers.filter((t) => t.team.slug === mySlug);
    return (
      myQuery.data?.transfers ??
      marketItems.filter((t) => t.team.slug === mySlug)
    );
  }, [demoMode, demoTransfers, marketItems, myQuery.data, mySlug]);
  const rumourItems = useMemo(
    () =>
      marketItems.filter((t) => {
        const bucket = statusBucket(t.status);
        return bucket === "rumour" || bucket === "negotiating";
      }),
    [marketItems],
  );

  const scopedItems =
    scope === "my" ? myItems : scope === "rumours" ? rumourItems : marketItems;
  const scopeLabel =
    scope === "my"
      ? myTeam
        ? `${myTeam.name} only`
        : "your club"
      : scope === "rumours"
        ? "rumours and talks across the league"
        : "the whole league";

  const summary = useMemo(() => windowSummary(scopedItems), [scopedItems]);
  const mySummary = useMemo(() => windowSummary(myItems), [myItems]);
  const myBalance = useMemo(
    () => clubWindows(myItems).find((row) => row.slug === mySlug) ?? null,
    [myItems, mySlug],
  );
  const clubs = useMemo(() => clubWindows(scopedItems), [scopedItems]);

  const positions = useMemo(
    () =>
      [...new Set(scopedItems.map((t) => t.position).filter(Boolean) as string[])].sort(),
    [scopedItems],
  );

  const filtered = useMemo(() => {
    const effective: TransferFilters = {
      ...filters,
      // Rumours tab is already rumours + talks; My club tab is already the
      // defined club. The remaining filters apply inside that scope.
      status: scope === "rumours" ? "all" : filters.status,
      club: scope === "my" ? "all" : filters.club,
    };
    const base = filterTransfers(scopedItems, effective).filter(
      (t) => position === "all" || t.position === position,
    );
    return sortTransfers(base, filters.sort);
  }, [scopedItems, filters, position, scope]);

  const biggestDeals = useMemo(
    () =>
      sortTransfers(
        scopedItems.filter(
          (t) => statusBucket(t.status) === "done" && parseFee(t.feeLabel).kind === "fee",
        ),
        "feeDesc",
      ).slice(0, 3),
    [scopedItems],
  );

  const latestUpdate = useMemo(() => {
    const times = marketItems
      .map((t) => new Date(t.updatedAt ?? t.createdAt).getTime())
      .filter((n) => Number.isFinite(n));
    return times.length ? new Date(Math.max(...times)) : null;
  }, [marketItems]);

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
    paramsFromState({ scope, filters, position }).toString() !==
    paramsFromState({
      scope,
      filters: DEFAULT_FILTERS,
      position: "all",
    }).toString();

  const clearFilters = () =>
    setSearchParams(paramsFromState({ scope, filters: DEFAULT_FILTERS, position: "all" }), {
      replace: true,
    });

  if (!demoMode && (marketQuery.isLoading || (!!mySlug && myQuery.isLoading))) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-2xl border border-[#E2DCCF] bg-[#FFFDF8]"
          />
        ))}
        <p className="text-base text-muted">Loading the transfer window…</p>
      </div>
    );
  }

  if (!demoMode && marketQuery.isError && myItems.length === 0) {
    const message =
      marketQuery.error instanceof ApiError
        ? marketQuery.error.message
        : "We could not reach the transfer board.";
    return (
      <div className="rounded-2xl border border-attention/25 bg-[#FFFDF8] px-5 py-10 text-center">
        <TriangleAlert className="mx-auto h-6 w-6 text-attention" />
        <p className="mt-2 text-lg font-semibold">The Transfers board did not load</p>
        <p className="mx-auto mt-1 max-w-md text-base text-muted">{message}</p>
        <Button className="mt-4" onClick={() => marketQuery.refetch()}>
          <RotateCcw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  const tabs: { key: Scope; label: string; count: number }[] = [
    {
      key: "my",
      label: myTeam ? `My club · ${myTeam.shortName}` : "My club",
      count: myItems.length,
    },
    { key: "market", label: "Whole market", count: marketItems.length },
    { key: "rumours", label: "Rumours", count: rumourItems.length },
  ];

  const myNet = myBalance ? myBalance.receivedM - myBalance.spendM : 0;

  return (
    <div className="space-y-6 text-[17px]">
      {demoMode && (
        <p className="flex items-start gap-2 rounded-xl border border-chalk/50 bg-chalk/10 px-3.5 py-2.5 text-sm text-ink/80">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Demo mode: this is the bundled sample board, not live transfer news.
          Sign in to see the real window.
        </p>
      )}

      {/* Hero: source/date seal, then the defined club first. */}
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <span className="inline-flex flex-wrap gap-x-2 rounded-full bg-[#E7ECF5] px-3 py-1.5 text-sm font-bold text-[#24457E]">
            {demoMode ? "Sample board" : "Fees as reported by each source"}
            {latestUpdate &&
              ` · updated ${latestUpdate.toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}`}
            {" · undisclosed fees excluded from money totals"}
          </span>
          <h1 className="font-display mt-4 text-5xl leading-[0.95] sm:text-6xl">
            Transfers, without the confusion.
          </h1>
          <p className="mt-3 max-w-xl text-xl leading-relaxed text-ink/80">
            Who arrives, who leaves and what it cost. Your club first, then the
            whole market, with rumours kept apart from done deals.
          </p>
          <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Scope">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={scope === tab.key}
                onClick={() => update({ scope: tab.key })}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-5 py-3 text-base font-black transition",
                  scope === tab.key
                    ? "bg-ink text-white"
                    : "border border-[#E2DCCF] bg-white text-ink hover:border-ink/30",
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "tabular-nums text-sm",
                    scope === tab.key ? "text-white/70" : "text-muted",
                  )}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/select-club"
              className="rounded-full px-5 py-3 text-base font-black text-white"
              style={{ backgroundColor: NAVY }}
            >
              {myTeam ? `Following ${myTeam.name} · change club` : "Follow your club"}
            </Link>
            <Link
              to="/my-club/terrace"
              className="rounded-full border-2 bg-transparent px-5 py-3 text-base font-black"
              style={{ borderColor: NAVY, color: NAVY }}
            >
              Talk rumours on the Terrace
            </Link>
          </div>
        </div>

        <aside
          className="rounded-3xl p-6 text-white sm:p-7"
          style={{ backgroundColor: NAVY }}
          aria-label="My club first"
        >
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-black uppercase tracking-wider">
            First card · My club
          </span>
          {myTeam ? (
            <>
              <div className="mt-3 flex items-center gap-3">
                <Crest slug={myTeam.slug} name={myTeam.name} size={44} />
                <h2 className="font-display text-4xl leading-none">
                  {myTeam.name} in the market
                </h2>
              </div>
              <p className="font-display mt-4 text-5xl leading-none">
                Net {myNet > 0 ? "+" : myNet < 0 ? "−" : ""}
                {formatMoneyM(Math.abs(myNet))}
              </p>
              <p className="mt-3 text-lg leading-relaxed text-white/85">
                {mySummary.arrivals} arrivals and {mySummary.departures} departures
                on the board, {mySummary.done} confirmed or done,{" "}
                {mySummary.rumours + mySummary.negotiating} rumours and talks.
                Arrivals in green, departures in red, fees as reported.
              </p>
              <button
                type="button"
                onClick={() => update({ scope: "my" })}
                className="mt-5 rounded-full bg-white px-5 py-3 text-base font-black"
                style={{ color: NAVY }}
              >
                See arrivals and departures
              </button>
            </>
          ) : (
            <>
              <h2 className="font-display mt-3 text-4xl leading-tight">
                Pick your club and it leads this page.
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-white/85">
                No club is defined on your account yet, so there is nothing to
                put first. Choose one and its arrivals and departures open the
                board every time.
              </p>
              <Link
                to="/select-club"
                className="mt-5 inline-block rounded-full bg-white px-5 py-3 text-base font-black"
                style={{ color: NAVY }}
              >
                Follow your club
              </Link>
            </>
          )}
        </aside>
      </div>

      {/* KPIs: one scope at a time, each number explained. */}
      <section aria-label="Window summary">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              value: String(summary.total),
              label: `moves tracked for ${scopeLabel}, all statuses`,
            },
            {
              value: `${summary.arrivals} in · ${summary.departures} out`,
              label: `arrivals and departures for ${scopeLabel}`,
            },
            {
              value: String(summary.done),
              label: `confirmed or done for ${scopeLabel}; rumours and talks (${summary.rumours + summary.negotiating}) counted apart`,
            },
            {
              value: formatMoneyM(summary.knownSpendM),
              label: `known fees on done deals for ${scopeLabel}; undisclosed fees excluded, each deal counted once`,
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#E2DCCF] bg-[#FFFDF8] p-5"
            >
              <p className="font-display text-4xl leading-none tabular-nums">{kpi.value}</p>
              <p className="mt-2 leading-snug text-muted">{kpi.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-muted">
          Different scopes, explained: these numbers describe{" "}
          <strong className="text-ink">{scopeLabel}</strong> only. Switch tabs
          and every number follows that tab; nothing is added across scopes.
        </p>
      </section>

      {/* Biggest deals in this scope. */}
      <section aria-label="Biggest deals">
        <h2 className="font-display text-4xl">Biggest deals</h2>
        <p className="mt-1 text-lg text-muted">
          Priced, confirmed or done deals for {scopeLabel}, biggest fee first.
        </p>
        {biggestDeals.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-black/10 bg-[#FFFDF8] px-5 py-8 text-center text-muted">
            No priced done deals for {scopeLabel} yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {biggestDeals.map((t) => {
              const arrival = t.direction === "in";
              return (
                <article
                  key={t.id}
                  className="rounded-2xl border border-[#E2DCCF] bg-[#FFFDF8] p-5"
                >
                  <span
                    className={cn(
                      "inline-block rounded-full px-2.5 py-1 text-xs font-black uppercase tracking-wide",
                      arrival
                        ? "bg-[#E3F0E6] text-[#0A5C2F]"
                        : "bg-[#FBE7E2] text-[#9B2C1D]",
                    )}
                  >
                    {arrival ? "Arrives" : "Leaves"} · {dealLabel(t)}
                  </span>
                  <h3 className="mt-2 text-xl font-bold leading-tight">{t.playerName}</h3>
                  <p className="font-display mt-1 text-4xl" style={{ color: NAVY }}>
                    {feeDisplay(t).text}
                  </p>
                  <p className="mt-1 text-muted">
                    {t.fromClub ?? "TBD"} → {t.toClub ?? "TBD"}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Timeline with one unified filter bar. */}
      <section aria-label="Timeline">
        <h2 className="font-display text-4xl">
          {scope === "my" && myTeam
            ? `${myTeam.name}: arrivals and departures`
            : scope === "rumours"
              ? "Rumours and talks"
              : "Whole-market timeline"}
        </h2>
        <p className="mt-1 text-lg text-muted">
          Direction, type and fee up front. Green arrives, red leaves.
        </p>

        <div className="mt-4 grid gap-3 rounded-2xl border border-[#E2DCCF] bg-[#FFFDF8] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block lg:col-span-2">
            <span className={labelClass}>Search player or club</span>
            <span className="relative mt-1.5 block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={filters.query}
                onChange={(e) => updateFilters({ query: e.target.value })}
                placeholder="Search…"
                className="w-full rounded-xl border border-[#CFC8B8] bg-white py-3 pl-10 pr-10 text-base outline-none placeholder:text-muted focus:ring-2 focus:ring-[#24457E]/20"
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
            </span>
          </label>

          {scope !== "my" && (
            <label className="block">
              <span className={labelClass}>Club</span>
              <select
                className={cn(selectClass, "mt-1.5")}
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
            </label>
          )}

          <label className="block">
            <span className={labelClass}>Position</span>
            <select
              className={cn(selectClass, "mt-1.5")}
              value={position}
              onChange={(e) => update({ position: e.target.value })}
            >
              <option value="all">All positions</option>
              {positions.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className={labelClass}>Type</span>
            <select
              className={cn(selectClass, "mt-1.5")}
              value={filters.deal}
              onChange={(e) => updateFilters({ deal: e.target.value as DealFilter })}
            >
              {DEAL_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          {scope !== "rumours" && (
            <label className="block">
              <span className={labelClass}>Status</span>
              <select
                className={cn(selectClass, "mt-1.5")}
                value={filters.status}
                onChange={(e) =>
                  updateFilters({ status: e.target.value as StatusFilter })
                }
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block">
            <span className={labelClass}>Fee</span>
            <select
              className={cn(selectClass, "mt-1.5")}
              value={filters.fee}
              onChange={(e) => updateFilters({ fee: e.target.value as FeeFilter })}
            >
              {FEE_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className={labelClass}>Sort</span>
            <select
              className={cn(selectClass, "mt-1.5")}
              value={filters.sort}
              onChange={(e) => updateFilters({ sort: e.target.value as SortKey })}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end gap-2">
            <div
              className="inline-flex rounded-xl bg-white p-1 ring-1 ring-[#CFC8B8]"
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
                    "rounded-lg px-3 py-2 text-sm font-bold transition",
                    filters.direction === tab.key
                      ? "bg-ink text-white"
                      : "text-muted hover:text-ink",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl border-2 px-4 py-2.5 font-black"
                style={{ borderColor: NAVY, color: NAVY }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-muted" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "move" : "moves"} for {scopeLabel}
          {scope !== "my" &&
            filters.club !== "all" &&
            ` involving ${PL_TEAMS.find((t) => t.slug === filters.club)?.name ?? filters.club}`}
        </p>

        <div className="mt-3 space-y-3">
          {scope === "my" && !myTeam ? (
            <div className="rounded-2xl border border-dashed border-black/10 bg-[#FFFDF8] px-5 py-10 text-center">
              <p className="text-lg font-semibold">No club defined yet</p>
              <p className="mx-auto mt-1 max-w-md text-muted">
                Follow a club and its arrivals and departures lead this board.
                The whole market and rumours are one tap away above.
              </p>
              <Link
                to="/select-club"
                className="mt-4 inline-block rounded-full px-5 py-3 font-black text-white"
                style={{ backgroundColor: NAVY }}
              >
                Follow your club
              </Link>
            </div>
          ) : scopedItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/10 bg-[#FFFDF8] px-5 py-10 text-center">
              <p className="text-lg font-semibold">Nothing on the board yet</p>
              <p className="mx-auto mt-1 max-w-md text-muted">
                No moves for {scopeLabel} right now. Check back when the first
                rumours and done deals land.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/10 bg-[#FFFDF8] px-5 py-10 text-center">
              <p className="text-lg font-semibold">No moves match those filters</p>
              <p className="mt-1 text-muted">Try another club, position or type.</p>
              <Button variant="secondary" className="mt-4" onClick={clearFilters}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <>
              {filtered.slice(0, visible).map((t) => (
                <TransferCard
                  key={t.id}
                  transfer={t}
                  votePending={voteMutation.isPending}
                  onVote={(v) => onVote(t.id, v)}
                />
              ))}
              {visible < filtered.length && (
                <Button
                  variant="secondary"
                  className="w-full py-3 text-base"
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                >
                  Show more ({filtered.length - visible} remaining)
                </Button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Club balance for this scope. */}
      <section aria-label="Club balance">
        <h2 className="font-display text-4xl">Club balance</h2>
        <p className="mt-1 text-lg text-muted">
          Bought, sold, what is left. Done deals only in the money columns;
          undisclosed fees excluded.
          {scope !== "my" && " Tap a club to filter the timeline."}
        </p>
        {clubs.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-black/10 bg-[#FFFDF8] px-5 py-8 text-center text-muted">
            No club activity for {scopeLabel} yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {clubs.map((row) => {
              const team = PL_TEAMS.find((t) => t.slug === row.slug)!;
              const net = row.receivedM - row.spendM;
              const gross = row.receivedM + row.spendM;
              const active = scope !== "my" && filters.club === row.slug;
              const content = (
                <>
                  <span className="flex items-center gap-2.5">
                    <Crest slug={row.slug} name={team.name} size={26} />
                    <span className="text-lg font-bold">{team.name}</span>
                    {row.slug === mySlug && (
                      <span
                        className="rounded-full px-2 py-0.5 text-xs font-black uppercase text-white"
                        style={{ backgroundColor: NAVY }}
                      >
                        My club
                      </span>
                    )}
                  </span>
                  <span className="mt-3 block h-3 overflow-hidden rounded-full bg-[#EDE8DC]">
                    <span
                      className="block h-full bg-[#0E7A3E]"
                      style={{
                        width: `${gross > 0 ? Math.round((row.receivedM / gross) * 100) : 0}%`,
                      }}
                    />
                  </span>
                  <span className="mt-2 block text-muted">
                    {row.arrivals} in · {row.departures} out
                    {row.unpriced > 0 && ` · ${row.unpriced} undisclosed`}
                    <br />
                    Spent {formatMoneyM(row.spendM)} · Received{" "}
                    {formatMoneyM(row.receivedM)}
                  </span>
                  <span
                    className={cn(
                      "mt-1 block text-xl font-black tabular-nums",
                      net > 0 ? "text-pitch" : net < 0 ? "text-attention" : "text-muted",
                    )}
                  >
                    Net {net > 0 ? "+" : net < 0 ? "−" : ""}
                    {formatMoneyM(Math.abs(net))}
                  </span>
                </>
              );
              const cardClass = cn(
                "block w-full rounded-2xl border bg-[#FFFDF8] p-5 text-left",
                active ? "border-[#24457E] ring-2 ring-[#24457E]/20" : "border-[#E2DCCF]",
              );
              return scope === "my" ? (
                <div key={row.slug} className={cardClass}>
                  {content}
                </div>
              ) : (
                <button
                  key={row.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updateFilters({ club: active ? "all" : row.slug })
                  }
                  className={cn(cardClass, "transition hover:border-ink/30")}
                >
                  {content}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* CTA */}
      <section
        className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-ink p-6 text-white sm:p-8"
        aria-label="Follow your club"
      >
        <div>
          <h2 className="font-display text-4xl">Don&apos;t miss the next deal.</h2>
          <p className="mt-1 text-lg text-white/80">
            {myTeam
              ? `${myTeam.name} leads this board. Vote on every rumour and argue it out on the Terrace.`
              : "Follow your club so its arrivals and departures lead this board."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/select-club"
            className="rounded-full px-5 py-3 text-base font-black text-white"
            style={{ backgroundColor: NAVY }}
          >
            {myTeam ? "Change club" : "Follow your club"}
          </Link>
          <Link
            to="/my-club/terrace"
            className="rounded-full bg-white px-5 py-3 text-base font-black text-ink"
          >
            Talk rumours on the Terrace
          </Link>
        </div>
      </section>
    </div>
  );
}

export function TransfersPage() {
  return (
    <div className="rounded-3xl bg-[#F7F5F1] p-4 sm:p-6">
      <TransfersBoard />
    </div>
  );
}

export function MyClubTransfersPage() {
  // Same board, same rule: the defined club's arrivals and departures first.
  return (
    <div className="rounded-3xl bg-[#F7F5F1] p-4 sm:p-6">
      <TransfersBoard />
    </div>
  );
}
