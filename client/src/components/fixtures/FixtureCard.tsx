import { Crest } from "@/components/Crest";
import { ResultBadge } from "@/components/fixtures/FormChips";
import { cn, formatKickoff } from "@/lib/utils";
import type { FixtureDto } from "@tribune/shared";
import { Link } from "react-router-dom";

export function FixtureCard({
  fixture,
  highlightSlug,
}: {
  fixture: FixtureDto;
  highlightSlug?: string;
}) {
  const finished = fixture.status === "finished";
  const live = fixture.status === "live";
  const showScore = finished || live;
  const homeHighlighted = highlightSlug === fixture.homeTeam.slug;
  const awayHighlighted = highlightSlug === fixture.awayTeam.slug;

  return (
    <Link
      to={`/fixtures/${fixture.id}`}
      className="block rounded-xl border border-line bg-white px-4 py-3.5 transition hover:border-floodlight/40 hover:shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-overline">{fixture.competition}</span>
        <div className="flex items-center gap-2">
          {fixture.resultForClub && <ResultBadge result={fixture.resultForClub} />}
          {live && (
            <span className="rounded-md bg-attention/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-attention">
              Live
            </span>
          )}
          <span className="text-meta">{formatKickoff(fixture.kickoffAt)}</span>
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Crest slug={fixture.homeTeam.slug} size={30} name={fixture.homeTeam.name} />
          <span
            className={cn(
              "text-team-code truncate",
              homeHighlighted ? "text-ink" : "text-ink/85",
            )}
          >
            {fixture.homeTeam.shortName}
          </span>
        </div>

        <div className="min-w-[4.5rem] text-center">
          {showScore ? (
            <p className="text-score text-score-sm">
              {fixture.homeScore ?? 0}
              <span className="mx-1 font-semibold text-muted/60">–</span>
              {fixture.awayScore ?? 0}
            </p>
          ) : (
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">vs</p>
          )}
        </div>

        <div className="flex min-w-0 items-center justify-end gap-2.5">
          <span
            className={cn(
              "text-team-code truncate",
              awayHighlighted ? "text-ink" : "text-ink/85",
            )}
          >
            {fixture.awayTeam.shortName}
          </span>
          <Crest slug={fixture.awayTeam.slug} size={30} name={fixture.awayTeam.name} />
        </div>
      </div>

      {fixture.venue && (
        <p className="mt-2.5 truncate text-meta">{fixture.venue}</p>
      )}
    </Link>
  );
}
