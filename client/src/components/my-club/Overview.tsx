import { Crest } from "@/components/Crest";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import {
  arsenalOverview,
  opponentLabel,
  ratingTone,
  type MiniStanding,
  type OverviewFixture,
  type RatedPlayer,
} from "@/data/arsenal-overview";
import { cn } from "@/lib/utils";
import { PL_TEAMS_BY_SLUG } from "@tribune/shared";
import { ChevronRight, Trophy } from "lucide-react";
import { Link } from "react-router-dom";

function formatMatchDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Europe/London",
  }).format(new Date(iso));
}

function formatMatchTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/London",
  }).format(new Date(iso));
}

function formatShortDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "Europe/London",
  }).format(new Date(iso));
}

function NextMatchCard({ match }: { match: OverviewFixture }) {
  const home = PL_TEAMS_BY_SLUG[match.homeSlug as keyof typeof PL_TEAMS_BY_SLUG];
  const away = opponentLabel(match.awaySlug);

  return (
    <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] px-5 py-3.5">
        <div className="flex items-center gap-2.5 text-sm text-muted">
          <span className="font-medium text-ink">{formatMatchDate(match.kickoffAt)}</span>
          <Trophy className="h-3.5 w-3.5 text-muted/70" />
          <span>{match.competition}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {match.broadcasters?.map((b) => (
            <span
              key={b}
              className="rounded-md bg-[#eef0f3] px-2.5 py-1 text-[11px] font-semibold text-ink"
            >
              {b}
            </span>
          ))}
        </div>
      </div>

      <div className="px-5 py-8 sm:px-8">
        <div className="mx-auto grid max-w-xl grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-8">
          <div className="flex flex-col items-center gap-2 text-center">
            <Crest slug={match.homeSlug} name={home?.name} size={72} />
            <p className="text-sm font-bold leading-tight">{home?.name ?? "Home"}</p>
            {match.homeRank != null && (
              <p className="text-xs text-muted">{match.homeRank}º</p>
            )}
          </div>

          <div className="text-center">
            <p className="text-3xl font-extrabold tabular-nums tracking-tight text-ink sm:text-4xl">
              {formatMatchTime(match.kickoffAt)}
            </p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-muted">
              Kick-off
            </p>
          </div>

          <div className="flex flex-col items-center gap-2 text-center">
            <Crest slug={match.awaySlug} name={away.name} size={72} />
            <p className="text-sm font-bold leading-tight">{away.name}</p>
            {match.awayRank != null && (
              <p className="text-xs text-muted">{match.awayRank}º</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-black/[0.05] px-5 py-3.5">
        <p className="text-sm text-muted">{match.venue}</p>
        <Link
          to={`/fixtures/${match.id}`}
          className="inline-flex items-center gap-0.5 text-sm font-semibold text-attention hover:underline"
        >
          See details
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function LastMatchRatings({
  match,
  ratings,
  average,
  complete,
  total,
}: {
  match: OverviewFixture;
  ratings: RatedPlayer[];
  average: number;
  complete: number;
  total: number;
}) {
  const home = PL_TEAMS_BY_SLUG[match.homeSlug as keyof typeof PL_TEAMS_BY_SLUG];
  const away = opponentLabel(match.awaySlug);
  const result = match.resultLabel ?? "Win";
  const progress = Math.round((complete / total) * 100);

  return (
    <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-black/[0.05] px-5 py-3.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm">
          <span className="font-bold tabular-nums">
            {home?.shortName} {match.homeScore}-{match.awayScore} {away.shortName}
          </span>
          <span className="text-muted">·</span>
          <span className="text-muted">{formatShortDate(match.kickoffAt)}</span>
          <span className="text-muted">·</span>
          <span className="text-muted">{match.isHome ? "Home" : "Away"}</span>
          <span
            className={cn(
              "rounded px-1.5 py-0.5 text-[11px] font-bold",
              result === "Win" && "bg-pitch/10 text-pitch",
              result === "Draw" && "bg-[#eef0f3] text-muted",
              result === "Loss" && "bg-attention/10 text-attention",
            )}
          >
            {result}
          </span>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Average</p>
          <p className={cn("text-2xl font-extrabold tabular-nums leading-none", ratingTone(average))}>
            {average.toFixed(1)}
          </p>
        </div>
      </div>

      <div className="px-5 py-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">Match ratings</h3>
          <p className="text-xs text-muted">
            {complete}/{total} ratings complete
          </p>
        </div>
        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-[#eef0f3]">
          <div className="h-full rounded-full bg-pitch" style={{ width: `${progress}%` }} />
        </div>

        <ul className="divide-y divide-black/[0.04]">
          {ratings.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2.5">
              <PlayerPhoto name={p.name} size={36} rounded="full" />
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#eef0f3] text-[10px] font-bold text-ink">
                {p.number}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{p.name}</p>
                <p className="text-[11px] text-muted">{p.position}</p>
              </div>
              <span className={cn("text-base font-extrabold tabular-nums", ratingTone(p.avg))}>
                {p.avg.toFixed(1)}
              </span>
            </li>
          ))}
        </ul>

        <Link
          to="/my-club/ratings"
          className="mt-4 flex w-full items-center justify-center rounded-xl bg-[#eef0f3] py-2.5 text-sm font-semibold text-ink hover:bg-[#e5e7eb]"
        >
          Rate the XI
        </Link>
      </div>
    </section>
  );
}

function MiniTable({
  rows,
  ptsFromLeader,
}: {
  rows: MiniStanding[];
  ptsFromLeader: number;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-black/[0.05] px-4 py-3">
        <h3 className="text-sm font-bold">Table</h3>
        <Link to="/my-club/table" className="text-xs font-semibold text-attention hover:underline">
          Full table
        </Link>
      </div>
      <div className="px-2 py-1">
        <div className="grid grid-cols-[28px_1fr_36px_36px] gap-1 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
          <span>#</span>
          <span>Club</span>
          <span className="text-right">Pts</span>
          <span className="text-right">GD</span>
        </div>
        <ul>
          {rows.map((r) => {
            const mine = r.slug === "arsenal";
            return (
              <li
                key={r.slug}
                className={cn(
                  "grid grid-cols-[28px_1fr_36px_36px] items-center gap-1 rounded-lg px-2 py-2",
                  mine && "bg-attention/[0.06]",
                )}
              >
                <span className="text-xs font-semibold tabular-nums text-muted">{r.rank}</span>
                <div className="flex min-w-0 items-center gap-2">
                  <Crest slug={r.slug} size={18} />
                  <span className={cn("truncate text-sm", mine ? "font-bold" : "font-medium")}>
                    {r.shortName}
                  </span>
                </div>
                <span className="text-right text-sm font-bold tabular-nums">{r.points}</span>
                <span className="text-right text-xs tabular-nums text-muted">
                  {r.gd > 0 ? `+${r.gd}` : r.gd}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="border-t border-black/[0.05] px-4 py-2.5 text-[11px] text-muted">
        {ptsFromLeader === 0
          ? "Level with the leaders on points"
          : `${ptsFromLeader} pts from the leaders`}
      </p>
    </section>
  );
}

function UpcomingRail({ fixtures }: { fixtures: OverviewFixture[] }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-black/[0.05] px-4 py-3">
        <h3 className="text-sm font-bold">Upcoming</h3>
        <Link
          to="/my-club/fixtures"
          className="text-xs font-semibold text-attention hover:underline"
        >
          All fixtures
        </Link>
      </div>
      <ul className="divide-y divide-black/[0.04]">
        {fixtures.map((fx) => {
          const oppSlug = fx.isHome ? fx.awaySlug : fx.homeSlug;
          const opp = opponentLabel(oppSlug);
          return (
            <li key={fx.id} className="flex items-center gap-3 px-4 py-3">
              <Crest slug={oppSlug} name={opp.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {fx.isHome ? "vs" : "@"} {opp.name}
                </p>
                <p className="text-xs text-muted">
                  {formatShortDate(fx.kickoffAt)} · {formatMatchTime(fx.kickoffAt)}
                </p>
              </div>
              <span className="rounded-md bg-[#eef0f3] px-2 py-0.5 text-[10px] font-bold uppercase text-muted">
                {fx.isHome ? "H" : "A"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TopRated({ players }: { players: RatedPlayer[] }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
      <div className="border-b border-black/[0.05] px-4 py-3">
        <h3 className="text-sm font-bold">Top rated</h3>
        <p className="text-[11px] text-muted">Last 5 matches</p>
      </div>
      <ol className="divide-y divide-black/[0.04]">
        {players.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
            <span className="w-4 text-xs font-bold text-muted">{i + 1}</span>
            <PlayerPhoto name={p.name} size={32} rounded="full" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{p.name}</p>
              <p className="text-[11px] text-muted">{p.position}</p>
            </div>
            <span className={cn("text-base font-extrabold tabular-nums", ratingTone(p.avg))}>
              {p.avg.toFixed(1)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function MyClubOverview() {
  const data = arsenalOverview;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-5">
      <div className="space-y-4">
        <NextMatchCard match={data.nextMatch} />
        <LastMatchRatings
          match={data.lastMatch}
          ratings={data.lastMatchRatings}
          average={data.lastMatchAverage}
          complete={data.ratingsComplete}
          total={data.ratingsTotal}
        />
      </div>
      <aside className="space-y-4 lg:sticky lg:top-[74px] lg:self-start">
        <MiniTable rows={data.miniTable} ptsFromLeader={data.clubStats.ptsFromLeader} />
        <UpcomingRail fixtures={data.upcoming} />
        <TopRated players={data.topRated} />
      </aside>
    </div>
  );
}
