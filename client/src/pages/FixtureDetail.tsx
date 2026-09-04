import { Crest } from "@/components/Crest";
import { api } from "@/api/client";
import { demoFixtures } from "@/data/demo-fixtures";
import { useAuthStore } from "@/stores/auth";
import { formatKickoff } from "@/lib/utils";
import type { FixtureDetailDto } from "@tribune/shared";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

function MatchHero({ fx }: { fx: FixtureDetailDto }) {
  const finished = fx.status === "finished";
  const live = fx.status === "live";

  return (
    <div className="rounded-2xl border border-line bg-white p-6">
      <p className="text-overline">
        {fx.competition} · {fx.round}
      </p>
      <div className="mt-6 flex items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Crest slug={fx.homeTeam.slug} size={56} name={fx.homeTeam.name} />
          <p className="text-sm font-bold tracking-tight">{fx.homeTeam.name}</p>
        </div>
        <div className="text-center">
          {finished || live ? (
            <p className="text-score text-score-lg">
              {fx.homeScore ?? 0}
              <span className="mx-2 font-semibold text-muted/50">–</span>
              {fx.awayScore ?? 0}
            </p>
          ) : (
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-muted">vs</p>
          )}
          {live && (
            <span className="mt-2 inline-block rounded-md bg-attention/15 px-2 py-0.5 text-xs font-bold text-attention">
              LIVE
            </span>
          )}
          <p className="mt-2 text-meta">{formatKickoff(fx.kickoffAt)}</p>
        </div>
        <div className="flex flex-col items-center gap-2 text-center">
          <Crest slug={fx.awayTeam.slug} size={56} name={fx.awayTeam.name} />
          <p className="font-semibold">{fx.awayTeam.name}</p>
        </div>
      </div>
      {fx.venue && <p className="mt-4 text-center text-sm text-muted">{fx.venue}</p>}
    </div>
  );
}

export function FixtureDetailPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const demoMode = useAuthStore((s) => s.demoMode);

  const query = useQuery({
    queryKey: ["fixture", matchId],
    queryFn: () => api.fixture(matchId!),
    enabled: !demoMode && Boolean(matchId),
    retry: false,
  });

  const demoFx = demoFixtures.find((f) => f.id === matchId);
  const fx: FixtureDetailDto | undefined = demoMode
    ? demoFx
      ? { ...demoFx, events: [], statistics: [] }
      : undefined
    : query.data?.fixture;

  if (!matchId) {
    return <p className="text-muted">Invalid match.</p>;
  }

  if (!demoMode && query.isLoading) {
    return <p className="text-muted">Loading match…</p>;
  }

  if (!fx) {
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">Fixture not found</p>
        <Link to="/fixtures" className="mt-3 inline-block text-floodlight underline">
          Back to fixtures
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link to="/fixtures" className="text-sm text-floodlight hover:underline">
        ← Fixtures
      </Link>
      <MatchHero fx={fx} />

      {fx.events.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Events</h2>
          <ul className="mt-3 divide-y divide-line">
            {fx.events.map((e, i) => (
              <li key={i} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-8 tabular-nums text-muted">{e.minute}'</span>
                <span className="font-medium">{e.player ?? e.detail}</span>
                <span className="text-muted">{e.type}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {fx.statistics.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Statistics</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {fx.statistics.map((s) => (
              <div key={s.teamName}>
                <p className="mb-2 font-semibold">{s.teamName}</p>
                <ul className="space-y-1 text-sm">
                  {s.stats.map((st) => (
                    <li key={st.label} className="flex justify-between gap-2">
                      <span className="text-muted">{st.label}</span>
                      <span className="font-medium tabular-nums">{st.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {fx.events.length === 0 && fx.statistics.length === 0 && (
        <p className="rounded-xl border border-dashed border-line bg-rail/40 px-4 py-6 text-center text-sm text-muted">
          Events and stats appear here when API-Football sync is configured for this fixture.
        </p>
      )}
    </div>
  );
}
