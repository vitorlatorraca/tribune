import { FixtureCard } from "@/components/fixtures/FixtureCard";
import { api } from "@/api/client";
import {
  demoFixtures,
  filterDemoFixtures,
  groupByCompetition,
  groupByRound,
  parsePlMatchday,
} from "@/data/demo-fixtures";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";
import type { FixtureDto, FixtureFilter } from "@tribune/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

const FILTERS: { id: FixtureFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "upcoming", label: "Upcoming" },
  { id: "results", label: "Results" },
];

function FixturesList({
  fixtures,
  highlightSlug,
}: {
  fixtures: FixtureDto[];
  highlightSlug?: string;
}) {
  const compGroups = groupByCompetition(fixtures);

  if (fixtures.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white/70 px-5 py-10 text-center">
        <p className="font-semibold">No fixtures</p>
        <p className="mt-1 text-sm text-muted">Try another filter or run sync when the API key is set.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {compGroups.map(([competition, items]) => {
        const roundGroups =
          competition === "Premier League" && items.some((f) => parsePlMatchday(f.round))
            ? groupByRound(items, true)
            : [{ label: competition, items }];

        return (
          <section key={competition}>
            <h2 className="text-overline mb-3">{competition}</h2>
            <div className="space-y-5">
              {roundGroups.map((round) => (
                <div key={round.label}>
                  {parsePlMatchday(round.label) > 0 && (
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      Matchday {parsePlMatchday(round.label)}
                    </h3>
                  )}
                  <div className="space-y-2">
                    {round.items.map((fx) => (
                      <FixtureCard key={fx.id} fixture={fx} highlightSlug={highlightSlug} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function FixturesPage() {
  const [filter, setFilter] = useState<FixtureFilter>("all");
  const demoMode = useAuthStore((s) => s.demoMode);

  const query = useQuery({
    queryKey: ["fixtures", filter],
    queryFn: () => api.fixtures({ filter }),
    enabled: !demoMode,
    retry: false,
  });

  const fixtures = useMemo(() => {
    if (demoMode) return filterDemoFixtures(demoFixtures, filter);
    return query.data?.fixtures ?? [];
  }, [demoMode, filter, query.data]);

  return (
    <div>
      <h1 className="text-page-title">Fixtures</h1>
      <p className="mt-1 text-sm font-medium text-muted">Premier League 2026–27 and cups when synced.</p>

      <div className="mt-4 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm font-semibold transition",
              filter === f.id
                ? "border-floodlight bg-floodlight/10 text-floodlight"
                : "border-line bg-white font-medium text-muted hover:border-floodlight/30",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!demoMode && query.isLoading && (
        <p className="mt-6 text-sm text-muted">Loading fixtures…</p>
      )}

      <div className="mt-5">
        <FixturesList fixtures={fixtures} />
      </div>
    </div>
  );
}

export function MyClubFixturesPage() {
  const [filter, setFilter] = useState<FixtureFilter>("all");
  const demoMode = useAuthStore((s) => s.demoMode);
  const teamSlug = useAuthStore((s) => s.user?.teamSlug) ?? "arsenal";

  const query = useQuery({
    queryKey: ["fixtures", "club", teamSlug, filter],
    queryFn: () => api.fixtures({ filter, teamSlug }),
    enabled: !demoMode && Boolean(teamSlug),
    retry: false,
  });

  const fixtures = useMemo(() => {
    if (demoMode) return filterDemoFixtures(demoFixtures, filter, teamSlug);
    return query.data?.fixtures ?? [];
  }, [demoMode, filter, teamSlug, query.data]);

  return (
    <div>
      <div className="mb-4 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm font-semibold",
              filter === f.id
                ? "border-floodlight bg-floodlight/10 text-floodlight"
                : "border-line bg-white font-medium text-muted",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      <FixturesList fixtures={fixtures} highlightSlug={teamSlug} />
    </div>
  );
}
