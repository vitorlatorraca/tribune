import { api } from "@/api/client";
import { Crest } from "@/components/Crest";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth";
import { useCommunityStore } from "@/stores/community";
import { cn } from "@/lib/utils";
import type { TransferDto, TransferStatus } from "@tribune/shared";
import { PL_TEAMS } from "@tribune/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Search, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";

type FilterKey = "all" | "rumour" | "negotiating" | "done" | "collapsed";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "rumour", label: "Rumours" },
  { key: "negotiating", label: "Negotiating" },
  { key: "done", label: "Done" },
  { key: "collapsed", label: "Collapsed" },
];

function statusBucket(status: TransferStatus): Exclude<FilterKey, "all"> {
  if (status === "rumour") return "rumour";
  if (status === "close" || status === "agreed") return "negotiating";
  if (status === "confirmed" || status === "done") return "done";
  return "collapsed";
}

function statusBadge(status: TransferStatus) {
  const bucket = statusBucket(status);
  if (bucket === "negotiating")
    return { label: "Negotiating", className: "bg-ink text-white" };
  if (bucket === "done")
    return { label: "Done", className: "bg-[#2563eb] text-white" };
  if (bucket === "collapsed")
    return { label: "Collapsed", className: "bg-attention/15 text-attention" };
  return { label: "Rumour", className: "bg-[#e8eaed] text-ink" };
}

function clubSlugFromName(name: string | null | undefined): string | null {
  if (!name) return null;
  const lower = name.toLowerCase();
  const hit = PL_TEAMS.find(
    (t) =>
      t.name.toLowerCase() === lower ||
      t.shortName.toLowerCase() === lower ||
      lower.includes(t.name.toLowerCase().split(" ")[0]!),
  );
  if (hit) return hit.slug;
  if (lower.includes("barcelona") || lower === "barça" || lower === "barca") return null;
  return null;
}

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function ClubChip({
  slug,
  name,
  shortName,
}: {
  slug: string | null;
  name: string | null;
  shortName?: string;
}) {
  if (!name) return <span className="text-sm text-muted">TBD</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium">
      {slug ? <Crest slug={slug} name={name} size={20} /> : null}
      <span className="max-w-[9rem] truncate">{shortName ?? name}</span>
    </span>
  );
}

function TransferCard({
  transfer,
  onVote,
}: {
  transfer: TransferDto;
  onVote: (vote: "sell" | "buy") => void;
}) {
  const [open, setOpen] = useState(false);
  const badge = statusBadge(transfer.status);
  const fromSlug = transfer.fromSlug ?? clubSlugFromName(transfer.fromClub);
  const toSlug = transfer.toSlug ?? clubSlugFromName(transfer.toClub);
  const fromShort =
    PL_TEAMS.find((t) => t.slug === fromSlug)?.shortName ?? transfer.fromClub;
  const toShort = PL_TEAMS.find((t) => t.slug === toSlug)?.shortName ?? transfer.toClub;
  const total = transfer.sellVotes + transfer.buyVotes || 1;
  const buyPct = Math.round((transfer.buyVotes / total) * 100);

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
                badge.className,
              )}
            >
              {badge.label}
            </span>
            {transfer.position && (
              <span className="text-xs font-semibold text-muted">{transfer.position}</span>
            )}
            {transfer.dealType && (
              <span className="text-xs text-muted">{transfer.dealType}</span>
            )}
          </div>

          <h3 className="mt-1.5 text-lg font-bold leading-tight text-ink sm:text-xl">
            {transfer.playerName}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-muted">
            <ClubChip slug={fromSlug} name={transfer.fromClub} shortName={fromShort ?? undefined} />
            <span className="font-bold text-attention">→</span>
            <ClubChip slug={toSlug} name={transfer.toClub} shortName={toShort ?? undefined} />
            <span className="text-sm font-semibold text-ink">
              {transfer.feeLabel ?? "fee n/d"}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              {relativeTime(transfer.createdAt)}
              {transfer.reporterName ? ` · ${transfer.reporterName}` : ""}
            </p>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink"
              onClick={() => setOpen((v) => !v)}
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

function TransfersBoard({ teamSlug }: { teamSlug?: string }) {
  const demoMode = useAuthStore((s) => s.demoMode);
  const demoTransfers = useCommunityStore((s) => s.transfers);
  const voteTransfer = useCommunityStore((s) => s.voteTransfer);
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [queryText, setQueryText] = useState("");

  const query = useQuery({
    queryKey: ["transfers", teamSlug ?? "all"],
    queryFn: () => api.transfers(teamSlug),
    enabled: !demoMode,
    retry: false,
  });

  const items = useMemo(() => {
    if (demoMode) {
      return teamSlug
        ? demoTransfers.filter((t) => t.team.slug === teamSlug)
        : demoTransfers;
    }
    return query.data?.transfers ?? [];
  }, [demoMode, demoTransfers, teamSlug, query.data]);

  const counts = useMemo(() => {
    const base = { all: items.length, rumour: 0, negotiating: 0, done: 0, collapsed: 0 };
    for (const t of items) base[statusBucket(t.status)] += 1;
    return base;
  }, [items]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return items.filter((t) => {
      if (filter !== "all" && statusBucket(t.status) !== filter) return false;
      if (!q) return true;
      return (
        t.playerName.toLowerCase().includes(q) ||
        (t.fromClub?.toLowerCase().includes(q) ?? false) ||
        (t.toClub?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, filter, queryText]);

  const trending = useMemo(() => {
    return [...items]
      .filter((t) => statusBucket(t.status) === "negotiating")
      .sort((a, b) => a.sellVotes + a.buyVotes - (b.sellVotes + b.buyVotes))
      .at(-1);
  }, [items]);

  const mostVoted = useMemo(() => {
    return [...items]
      .map((t) => ({ t, votes: t.sellVotes + t.buyVotes }))
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 5);
  }, [items]);

  const voteMutation = useMutation({
    mutationFn: ({ id, vote }: { id: string; vote: "sell" | "buy" }) =>
      api.voteTransfer(id, vote),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["transfers"] }),
  });

  function onVote(id: string, vote: "sell" | "buy") {
    if (demoMode) voteTransfer(id, vote);
    else voteMutation.mutate({ id, vote });
  }

  if (!demoMode && query.isLoading) {
    return <p className="text-sm text-muted">Loading transfer window…</p>;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
      <div className="min-w-0 space-y-3">
        <div className="flex gap-1 overflow-x-auto pb-1">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition",
                  active
                    ? "bg-ink text-white"
                    : "bg-white text-muted ring-1 ring-black/[0.08] hover:text-ink",
                )}
              >
                {f.label}
                <span
                  className={cn(
                    "tabular-nums text-xs",
                    active ? "text-white/70" : "text-muted",
                  )}
                >
                  {counts[f.key]}
                </span>
              </button>
            );
          })}
        </div>

        <label className="relative block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search player…"
            className="w-full rounded-xl border border-black/[0.06] bg-white py-3 pl-10 pr-4 text-sm outline-none placeholder:text-muted focus:ring-2 focus:ring-floodlight/15"
          />
        </label>

        {trending && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-black/[0.06] bg-white px-3.5 py-2.5 text-xs shadow-sm">
            <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wide text-attention">
              <TrendingUp className="h-3.5 w-3.5" />
              Trending
            </span>
            <PlayerPhoto
              name={trending.playerName}
              apiFootballId={trending.apiFootballId}
              size={28}
              rounded="lg"
            />
            <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              Negotiating
            </span>
            <span className="font-semibold text-ink">{trending.playerName}</span>
            <span className="inline-flex items-center gap-1 text-muted">
              {(trending.fromSlug || clubSlugFromName(trending.fromClub)) && (
                <Crest
                  slug={(trending.fromSlug || clubSlugFromName(trending.fromClub))!}
                  size={16}
                />
              )}
              {PL_TEAMS.find((t) => t.slug === (trending.fromSlug || clubSlugFromName(trending.fromClub)))
                ?.shortName ?? trending.fromClub}
              <span className="font-bold text-attention">→</span>
              {(trending.toSlug || clubSlugFromName(trending.toClub)) && (
                <Crest
                  slug={(trending.toSlug || clubSlugFromName(trending.toClub))!}
                  size={16}
                />
              )}
              {PL_TEAMS.find((t) => t.slug === (trending.toSlug || clubSlugFromName(trending.toClub)))
                ?.shortName ?? trending.toClub}
            </span>
            <span className="font-semibold text-ink">{trending.feeLabel ?? "fee n/d"}</span>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/10 bg-white px-5 py-10 text-center">
            <p className="font-semibold">Quiet window</p>
            <p className="mt-1 text-sm text-muted">No moves for this filter yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((t) => (
              <TransferCard key={t.id} transfer={t} onVote={(v) => onVote(t.id, v)} />
            ))}
          </div>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-[74px] lg:self-start">
        <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
          <div className="border-b border-black/[0.05] px-4 py-3">
            <h3 className="text-sm font-bold uppercase tracking-wide">In this list</h3>
          </div>
          <ul className="divide-y divide-black/[0.04] px-4">
            {(
              [
                ["rumour", "Rumours"],
                ["negotiating", "Negotiating"],
                ["done", "Done"],
                ["collapsed", "Collapsed"],
              ] as const
            ).map(([key, label]) => (
              <li key={key} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-muted">{label}</span>
                <span className="font-bold tabular-nums">{counts[key]}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
          <div className="border-b border-black/[0.05] px-4 py-3">
            <h3 className="text-sm font-bold uppercase tracking-wide">Most voted</h3>
          </div>
          {mostVoted.length === 0 || mostVoted.every((m) => m.votes === 0) ? (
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
                    <p className="text-[11px] text-muted">{statusBadge(t.status).label}</p>
                  </div>
                  <span className="text-xs font-bold tabular-nums text-muted">{votes}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </aside>
    </div>
  );
}

export function TransfersPage() {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-[#f3f4f6] p-4 sm:p-5">
      <h1 className="text-xl font-bold tracking-tight">Transfer window</h1>
      <p className="mt-1 text-sm text-muted">
        Rumours, talks and done deals — vote with the terrace.
      </p>
      <div className="mt-4">
        <TransfersBoard />
      </div>
    </div>
  );
}

export function MyClubTransfersPage() {
  const teamSlug = useAuthStore((s) => s.user?.teamSlug) ?? "arsenal";
  return <TransfersBoard teamSlug={teamSlug} />;
}
