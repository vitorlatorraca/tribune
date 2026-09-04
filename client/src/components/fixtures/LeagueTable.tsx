import { Crest } from "@/components/Crest";
import { FormChips } from "@/components/fixtures/FormChips";
import { cn } from "@/lib/utils";
import type { StandingRowDto } from "@tribune/shared";

export function LeagueTable({
  rows,
  highlightSlug,
}: {
  rows: StandingRowDto[];
  highlightSlug?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
            <th className="px-3 py-3 w-10">#</th>
            <th className="px-3 py-3">Club</th>
            <th className="px-2 py-3 text-center">P</th>
            <th className="px-2 py-3 text-center">W</th>
            <th className="px-2 py-3 text-center">D</th>
            <th className="px-2 py-3 text-center">L</th>
            <th className="px-2 py-3 text-center">GF</th>
            <th className="px-2 py-3 text-center">GA</th>
            <th className="px-2 py-3 text-center">GD</th>
            <th className="px-2 py-3 text-center font-bold">Pts</th>
            <th className="px-3 py-3">Form</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const mine = row.team.slug === highlightSlug;
            return (
              <tr
                key={row.team.id}
                className={cn(
                  "border-b border-line/70 last:border-0",
                  mine && "bg-floodlight/6",
                )}
              >
                <td className="px-3 py-2.5 tabular-nums text-muted">{row.rank}</td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Crest slug={row.team.slug} size={20} name={row.team.name} />
                    <span className={cn("font-medium", mine && "text-floodlight")}>
                      {row.team.name}
                    </span>
                  </div>
                </td>
                <td className="px-2 py-2.5 text-center tabular-nums">{row.played}</td>
                <td className="px-2 py-2.5 text-center tabular-nums">{row.won}</td>
                <td className="px-2 py-2.5 text-center tabular-nums">{row.drawn}</td>
                <td className="px-2 py-2.5 text-center tabular-nums">{row.lost}</td>
                <td className="px-2 py-2.5 text-center tabular-nums">{row.goalsFor}</td>
                <td className="px-2 py-2.5 text-center tabular-nums">{row.goalsAgainst}</td>
                <td className="px-2 py-2.5 text-center tabular-nums">{row.goalDiff}</td>
                <td className="px-2 py-2.5 text-center tabular-nums font-bold">{row.points}</td>
                <td className="px-3 py-2.5">
                  <FormChips form={row.form} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
