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
  parseFee,
  sortTransfers,
  STATUS_LABEL,
  statusBucket,
} from "@/lib/transfers";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";
import { useCommunityStore } from "@/stores/community";
import type { TransferDto } from "@tribune/shared";
import { PL_TEAMS } from "@tribune/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Info, RotateCcw, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

/**
 * Transfers v2 — parity with Tribuna's Vai e Vem v2 (approved 29 Dec 2026).
 *
 * Simple on purpose: title, your club first, the whole market's 5 trending
 * deals in the SAME cards as your club's negotiations, club balance, then a
 * timeline with search only. No hero card, no tabs, no see-all/more buttons,
 * no filter bar. Clean #F8FAFC background, navy #24457E accent, Inter/system
 * font. ARRIVES is green, LEAVES is red. Data, auth, demo board and the
 * Sell/Buy vote are the existing ones, unchanged.
 */

const NAVY = "#24457E";
const FONT =
  'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function feeDisplay(t: TransferDto): string {
  const fee = parseFee(t.feeLabel);
  if (fee.kind === "fee" && fee.amountM !== null)
    return formatMoneyM(fee.amountM, fee.currency ?? "£");
  if (fee.kind === "loan") return "Loan";
  if (fee.kind === "free") return "Free";
  if (fee.kind === "undisclosed") return "Undisclosed";
  return t.feeLabel?.trim() || "Fee n/d";
}

function dealSuffix(t: TransferDto): string {
  const kind = dealKind(t);
  if (kind === "loan") return " · loan";
  if (kind === "free") return " · free transfer";
  if (kind === "other") return " · swap / other";
  return "";
}

function DirectionTag({ transfer }: { transfer: TransferDto }) {
  const arrival = transfer.direction === "in";
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1.5 text-xs font-extrabold uppercase tracking-wide",
        arrival ? "bg-[#E3F0E6] text-[#0A5C2F]" : "bg-[#FDECEA] text-[#B3261E]",
      )}
      title={
        arrival
          ? `Arrival at ${transfer.team.name}`
          : `Departure from ${transfer.team.name}`
      }
    >
      {arrival ? "Arrives" : "Leaves"}
    </span>
  );
}

/** The one card, reused for your club and for the whole market. */
function TransferCard({
  transfer,
  onVote,
  votePending,
}: {
  transfer: TransferDto;
  onVote: (vote: "sell" | "buy") => void;
  votePending: boolean;
}) {
  const total = transfer.sellVotes + transfer.buyVotes || 1;
  const buyPct = Math.round((transfer.buyVotes / total) * 100);

  return (
    <article className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-[18px]">
      <div className="flex items-start justify-between gap-2.5">
        <PlayerPhoto
          name={transfer.playerName}
          apiFootballId={transfer.apiFootballId}
          size={60}
          rounded="full"
        />
        <DirectionTag transfer={transfer} />
      </div>

      <h3 className="mt-3.5 text-xl font-bold leading-tight tracking-tight text-[#0F172A]">
        {transfer.playerName}
      </h3>
      <p className="mt-1 min-h-[42px] text-sm leading-relaxed text-[#64748B]">
        {transfer.fromClub ?? "TBD"} → {transfer.toClub ?? "TBD"}
        {dealSuffix(transfer)}
      </p>

      <div className="mt-3.5 flex items-baseline justify-between gap-2 border-t border-[#F1F5F9] pt-3.5">
        <span className="text-lg font-extrabold tabular-nums text-[#0F172A]">
          {feeDisplay(transfer)}
        </span>
        <span className="text-[13px] font-semibold text-[#64748B]">
          {STATUS_LABEL[transfer.status]}
        </span>
      </div>

      <div className="mt-3.5">
        <div className="mb-1.5 flex justify-between text-[13px] font-semibold text-[#64748B]">
          <span>Sell {100 - buyPct}%</span>
          <span>Buy {buyPct}%</span>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-[#EEF0F3]">
          <div className="bg-[#B3261E]" style={{ width: `${100 - buyPct}%` }} />
          <div className="bg-[#0E7A3E]" style={{ width: `${buyPct}%` }} />
        </div>
        <div className="mt-2.5 flex gap-2">
          <Button
            variant={transfer.myVote === "sell" ? "primary" : "secondary"}
            className={cn(
              "flex-1 py-2 text-sm font-bold",
              transfer.myVote === "sell" && "bg-[#B3261E] hover:opacity-90",
            )}
            disabled={votePending}
            onClick={() => onVote("sell")}
          >
            Sell ({transfer.sellVotes})
          </Button>
          <Button
            variant={transfer.myVote === "buy" ? "primary" : "secondary"}
            className={cn(
              "flex-1 py-2 text-sm font-bold",
              transfer.myVote === "buy" && "bg-[#0E7A3E] hover:opacity-90",
            )}
            disabled={votePending}
            onClick={() => onVote("buy")}
          >
            Buy ({transfer.buyVotes})
          </Button>
        </div>
      </div>
    </article>
  );
}

function SectionTitle({ title, hint }: { title: string; hint: string }) {
  return (
    <>
      <h2 className="mt-10 text-[21px] font-bold tracking-tight text-[#0F172A]">
        {title}
      </h2>
      <p className="mb-4 mt-1.5 text-sm text-[#64748B]">{hint}</p>
    </>
  );
}

function TransfersBoard() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const mySlug = useAuthStore((s) => s.user?.teamSlug) ?? null;
  const demoTransfers = useCommunityStore((s) => s.transfers);
  const voteTransfer = useCommunityStore((s) => s.voteTransfer);
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");

  const myTeam = PL_TEAMS.find((t) => t.slug === mySlug) ?? null;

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
    return myQuery.data?.transfers ?? marketItems.filter((t) => t.team.slug === mySlug);
  }, [demoMode, demoTransfers, marketItems, myQuery.data, mySlug]);

  const myCards = useMemo(
    () => sortTransfers(myItems, "latest").slice(0, 6),
    [myItems],
  );

  // The 5 trending deals: biggest priced done deals first, filled with the
  // latest moves if the window has fewer than five priced done deals.
  const trending = useMemo(() => {
    const priced = sortTransfers(
      marketItems.filter(
        (t) => statusBucket(t.status) === "done" && parseFee(t.feeLabel).kind === "fee",
      ),
      "feeDesc",
    );
    if (priced.length >= 5) return priced.slice(0, 5);
    const seen = new Set(priced.map((t) => t.id));
    const fill = sortTransfers(marketItems, "latest").filter((t) => !seen.has(t.id));
    return [...priced, ...fill].slice(0, 5);
  }, [marketItems]);

  const clubs = useMemo(
    () =>
      clubWindows(marketItems)
        .map((row) => ({ ...row, net: row.receivedM - row.spendM }))
        .sort((a, b) => b.net - a.net),
    [marketItems],
  );

  const timeline = useMemo(
    () =>
      sortTransfers(
        filterTransfers(marketItems, { ...DEFAULT_FILTERS, query }),
        "latest",
      ),
    [marketItems, query],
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

  const cardGrid = (items: TransferDto[]) => (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((t) => (
        <TransferCard
          key={t.id}
          transfer={t}
          votePending={voteMutation.isPending}
          onVote={(v) => onVote(t.id, v)}
        />
      ))}
    </div>
  );

  if (!demoMode && (marketQuery.isLoading || (!!mySlug && myQuery.isLoading))) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white"
          />
        ))}
        <p className="text-base text-[#64748B]">Loading the transfer window…</p>
      </div>
    );
  }

  if (!demoMode && marketQuery.isError && myItems.length === 0) {
    const message =
      marketQuery.error instanceof ApiError
        ? marketQuery.error.message
        : "We could not reach the transfer board.";
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-10 text-center">
        <TriangleAlert className="mx-auto h-6 w-6 text-[#B3261E]" />
        <p className="mt-2 text-lg font-semibold text-[#0F172A]">
          The Transfers board did not load
        </p>
        <p className="mx-auto mt-1 max-w-md text-base text-[#64748B]">{message}</p>
        <Button className="mt-4" onClick={() => marketQuery.refetch()}>
          <RotateCcw className="mr-1.5 h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  return (
    <div>
      {demoMode && (
        <p className="mb-5 flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#334155]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Demo mode: this is the bundled sample board, not live transfer news.
          Sign in to see the real window.
        </p>
      )}

      <p
        className="mb-[18px] text-sm font-extrabold uppercase tracking-[0.14em]"
        style={{ color: NAVY }}
      >
        Tribune
      </p>
      <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-[#0F172A] sm:text-[44px]">
        Transfers
      </h1>
      <p className="mt-2.5 text-base text-[#64748B]">
        Who arrives and who leaves. Your club first, then the market.
      </p>

      {/* Your club first. */}
      <SectionTitle
        title="Your club"
        hint={
          myTeam
            ? `Recent negotiations at ${myTeam.name}`
            : "Recent negotiations at your club"
        }
      />
      {!myTeam ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-8 text-center">
          <p className="text-base font-semibold text-[#0F172A]">No club defined yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B]">
            Follow a club and its arrivals and departures lead this page.
          </p>
          <Link
            to="/select-club"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-bold text-white"
            style={{ backgroundColor: NAVY }}
          >
            Follow your club
          </Link>
        </div>
      ) : myCards.length === 0 ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-8 text-center text-sm text-[#64748B]">
          No moves for {myTeam.name} on the board yet.
        </p>
      ) : (
        cardGrid(myCards)
      )}

      {/* Whole market: the 5 trending deals, same cards. */}
      <SectionTitle title="Whole market" hint="The 5 trending deals" />
      {trending.length === 0 ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-8 text-center text-sm text-[#64748B]">
          No deals on the board yet.
        </p>
      ) : (
        cardGrid(trending)
      )}

      {/* Club balance. */}
      <SectionTitle title="Club balance" hint="Income minus spending in the market" />
      {clubs.length === 0 ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-8 text-center text-sm text-[#64748B]">
          No club activity yet.
        </p>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          {clubs.map((row, i) => {
            const team = PL_TEAMS.find((t) => t.slug === row.slug);
            if (!team) return null;
            return (
              <div
                key={row.slug}
                className={cn(
                  "flex items-center justify-between gap-3 px-[18px] py-[15px]",
                  i > 0 && "border-t border-[#F1F5F9]",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Crest slug={row.slug} name={team.name} size={26} />
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold text-[#0F172A]">
                      {team.name}
                      {row.slug === mySlug && (
                        <span
                          className="ml-2 rounded-full px-2 py-0.5 align-middle text-[11px] font-extrabold uppercase text-white"
                          style={{ backgroundColor: NAVY }}
                        >
                          Your club
                        </span>
                      )}
                    </span>
                    <span className="block text-[13px] text-[#64748B]">
                      {row.arrivals} in · {row.departures} out · Spent{" "}
                      {formatMoneyM(row.spendM)} · Received{" "}
                      {formatMoneyM(row.receivedM)}
                      {row.unpriced > 0 && ` · ${row.unpriced} undisclosed`}
                    </span>
                  </span>
                </span>
                <span
                  className="shrink-0 text-base font-extrabold tabular-nums"
                  style={{
                    color: row.net > 0 ? NAVY : row.net < 0 ? "#B3261E" : "#0F172A",
                  }}
                >
                  {row.net > 0 ? "+" : row.net < 0 ? "−" : ""}
                  {formatMoneyM(Math.abs(row.net))}
                </span>
              </div>
            );
          })}
        </section>
      )}

      {/* Timeline: search only. */}
      <SectionTitle title="Timeline" hint="Every move, newest first" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search player or club"
        aria-label="Search player or club"
        className="mb-3.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3.5 text-base text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:ring-2 focus:ring-[#24457E]/20"
      />
      {timeline.length === 0 ? (
        <p className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-8 text-center text-sm text-[#64748B]">
          {query.trim()
            ? `No moves match “${query.trim()}”.`
            : "No moves on the board yet."}
        </p>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          {timeline.map((t, i) => {
            const arrival = t.direction === "in";
            const date = new Date(t.updatedAt ?? t.createdAt);
            return (
              <div
                key={t.id}
                className={cn(
                  "flex items-center gap-3.5 px-[18px] py-3.5",
                  i > 0 && "border-t border-[#F1F5F9]",
                )}
              >
                <PlayerPhoto
                  name={t.playerName}
                  apiFootballId={t.apiFootballId}
                  size={52}
                  rounded="full"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-[#0F172A]">
                    {t.playerName}
                  </p>
                  <p className="mt-0.5 truncate text-sm text-[#64748B]">
                    {t.position ? `${t.position} · ` : ""}
                    {arrival
                      ? `arrives at ${t.toClub ?? t.team.name}`
                      : `leaves ${t.fromClub ?? t.team.name}`}
                    {" · "}
                    {STATUS_LABEL[t.status]}
                  </p>
                </div>
                <span className="hidden shrink-0 text-[13px] text-[#94A3B8] sm:block">
                  {date.toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
                <DirectionTag transfer={t} />
              </div>
            );
          })}
        </section>
      )}

      <p className="mt-7 text-[13px] text-[#94A3B8]">
        {demoMode
          ? "Sample board."
          : "Fees as reported by each source · undisclosed fees excluded from money totals."}
        {latestUpdate &&
          ` Updated ${latestUpdate.toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}.`}
      </p>
    </div>
  );
}

function TransfersShell() {
  return (
    <div
      className="bg-[#F8FAFC] px-1 py-6 text-[#0F172A] antialiased sm:px-2 sm:py-8"
      style={{ fontFamily: FONT }}
    >
      <div className="mx-auto max-w-[1080px]">
        <TransfersBoard />
      </div>
    </div>
  );
}

export function TransfersPage() {
  return <TransfersShell />;
}

export function MyClubTransfersPage() {
  // Same board, same rule: your club first, then the market.
  return <TransfersShell />;
}
