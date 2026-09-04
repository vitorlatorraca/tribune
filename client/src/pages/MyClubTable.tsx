import { LeagueTable } from "@/components/fixtures/LeagueTable";
import { api } from "@/api/client";
import { demoStandings } from "@/data/demo-fixtures";
import { useAuthStore } from "@/stores/auth";
import { CURRENT_SEASON_LABEL } from "@tribune/shared";
import { useQuery } from "@tanstack/react-query";

export function MyClubTablePage() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const teamSlug = useAuthStore((s) => s.user?.teamSlug) ?? "arsenal";

  const query = useQuery({
    queryKey: ["standings"],
    queryFn: api.standings,
    enabled: !demoMode,
    retry: false,
  });

  const rows = demoMode ? demoStandings : (query.data?.standings ?? []);

  return (
    <div>
      <p className="mb-4 text-sm text-muted">
        Premier League · {CURRENT_SEASON_LABEL}
      </p>
      {!demoMode && query.isLoading && (
        <p className="text-sm text-muted">Loading table…</p>
      )}
      <LeagueTable rows={rows} highlightSlug={teamSlug} />
    </div>
  );
}
