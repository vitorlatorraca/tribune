import { Crest } from "@/components/Crest";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { UserAvatar } from "@/components/UserAvatar";
import { api } from "@/api/client";
import { PERSONAS } from "@/data/personas";
import { useAuthStore } from "@/stores/auth";
import { useCommunityStore } from "@/stores/community";
import { demoFixtures, filterDemoFixtures } from "@/data/demo-fixtures";
import { formatKickoff } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Flame } from "lucide-react";
import { Link } from "react-router-dom";
const TRENDING = [
  { tag: "#Enzo", posts: "3.1k posts · £125m", hot: true },
  { tag: "#Guimaraes", posts: "1.8k posts · Arsenal", hot: true },
  { tag: "#Rogers", posts: "1.5k posts · Chelsea", hot: true },
  { tag: "#Tonali", posts: "1.2k posts · Spurs", hot: true },
  { tag: "#DeadlineDay", posts: "980 posts · window", hot: false },
];

const INFLUENCERS = [
  { handle: "tribune_admin" as const, verified: true },
  { handle: "terrace_desk" as const, verified: true },
  { handle: "gunner_terrace" as const, verified: false },
];

export function FeedRightRail() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const demoTransfers = useCommunityStore((s) => s.transfers).slice(0, 4);

  const { data: fixturesData } = useQuery({
    queryKey: ["fixtures", "upcoming"],
    queryFn: () => api.fixtures({ filter: "upcoming" }),
    enabled: !demoMode,
  });

  const { data: transfersData } = useQuery({
    queryKey: ["transfers", "rail"],
    queryFn: () => api.transfers(),
    enabled: !demoMode,
  });

  const upcoming = demoMode
    ? filterDemoFixtures(demoFixtures, "upcoming").slice(0, 4)
    : (fixturesData?.fixtures.slice(0, 4) ?? []);

  const transfers = demoMode ? demoTransfers : (transfersData?.transfers.slice(0, 4) ?? []);
  return (
    <aside className="hidden w-[300px] shrink-0 flex-col gap-3 lg:flex">
      <section className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Upcoming fixtures
          </h2>
          <Link to="/fixtures" className="text-xs font-semibold text-floodlight hover:underline">
            Schedule
          </Link>
        </div>
        <ul className="space-y-3">
          {upcoming.map((fx) => (
            <li key={fx.id}>
              <Link
                to={`/fixtures/${fx.id}`}
                className="flex items-center gap-2 rounded-xl px-1 py-1 hover:bg-rail/50"
              >
                <Crest slug={fx.homeTeam.slug} size={22} />
                <span className="w-8 text-xs font-semibold">{fx.homeTeam.shortName}</span>
                <div className="min-w-0 flex-1 text-center">
                  <p className="text-[11px] font-medium text-muted">
                    {formatKickoff(fx.kickoffAt, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  <p className="truncate text-[10px] text-muted/80">{fx.competition}</p>
                </div>
                <span className="w-8 text-right text-xs font-semibold">{fx.awayTeam.shortName}</span>
                <Crest slug={fx.awayTeam.slug} size={22} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
          Trending now
        </h2>
        <ol className="space-y-3">
          {TRENDING.map((t, i) => (
            <li key={t.tag} className="flex items-start gap-2">
              <span className="w-4 text-xs font-bold text-muted">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-sm font-semibold">
                  {t.tag}
                  {t.hot && <Flame className="h-3.5 w-3.5 text-attention" />}
                </p>
                <p className="text-[11px] text-muted">{t.posts}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
          Tribune influencers
        </h2>
        <ul className="space-y-3">
          {INFLUENCERS.map(({ handle, verified }) => {
            const u = PERSONAS[handle];
            return (
            <li key={u.handle} className="flex items-center gap-2">
              <UserAvatar name={u.displayName} avatarUrl={u.avatarUrl} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {u.displayName}
                  {verified && (
                    <span className="ml-1 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-floodlight text-[8px] text-white">
                      ✓
                    </span>
                  )}
                </p>
                <p className="truncate text-[11px] text-muted">@{u.handle}</p>
              </div>
              <Link
                to={`/profile/${u.handle}`}
                className="rounded-full border border-line px-3 py-1 text-xs font-semibold hover:bg-rail"
              >
                Follow
              </Link>
            </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Transfer window
          </h2>
          <Link to="/transfers" className="text-xs font-semibold text-floodlight hover:underline">
            See all
          </Link>
        </div>
        <ul className="space-y-3">
          {transfers.map((t) => {
            const total = t.sellVotes + t.buyVotes || 1;
            const buyPct = Math.round((t.buyVotes / total) * 100);
            return (
              <li key={t.id}>
                <div className="flex items-center gap-2">
                  <PlayerPhoto name={t.playerName} apiFootballId={t.apiFootballId} size={32} rounded="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{t.playerName}</p>
                      <Crest slug={t.team.slug} size={18} />
                    </div>
                    <p className="text-[11px] text-muted">
                      {t.fromClub} → {t.toClub}
                    </p>
                  </div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rail">
                  <div className="h-full bg-pitch" style={{ width: `${buyPct}%` }} />
                </div>
                <p className="mt-1 text-[10px] text-muted">
                  Fan buy sentiment {buyPct}%
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </aside>
  );
}
