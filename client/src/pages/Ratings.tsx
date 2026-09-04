import { api } from "@/api/client";
import { Crest } from "@/components/Crest";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { Button } from "@/components/ui/button";
import { ratingTone } from "@/data/arsenal-overview";
import { useAuthStore } from "@/stores/auth";
import { useCommunityStore } from "@/stores/community";
import { cn } from "@/lib/utils";
import type { MatchRatingsDto } from "@tribune/shared";
import { PL_TEAMS_BY_SLUG } from "@tribune/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

const SCORE_STEPS = Array.from({ length: 37 }, (_, i) => 1 + i * 0.25);

function formatMatchDay(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "Europe/London",
  })
    .format(new Date(iso))
    .toUpperCase();
}

function resultLabel(data: MatchRatingsDto): { text: string; className: string } {
  if (data.homeScore == null || data.awayScore == null) {
    return { text: "FT", className: "text-muted" };
  }
  const ours = data.isHome ? data.homeScore : data.awayScore;
  const theirs = data.isHome ? data.awayScore : data.homeScore;
  if (ours > theirs) return { text: "Win", className: "text-pitch" };
  if (ours < theirs) return { text: "Loss", className: "text-attention" };
  return { text: "Draw", className: "text-muted" };
}

export function MyClubRatingsPage() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const teamSlug = useAuthStore((s) => s.user?.teamSlug) ?? "arsenal";
  const demoRatings = useCommunityStore((s) => s.ratings);
  const ratePlayer = useCommunityStore((s) => s.ratePlayer);
  const queryClient = useQueryClient();
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [draftScore, setDraftScore] = useState(7.5);
  const [rateMode, setRateMode] = useState(false);

  const matchesQuery = useQuery({
    queryKey: ["rating-matches", teamSlug],
    queryFn: () => api.ratingMatches(teamSlug),
    enabled: !demoMode,
    retry: false,
  });

  const fixtureId = demoMode ? "fx-1" : matchesQuery.data?.matches[0]?.fixtureId;

  const ratingsQuery = useQuery({
    queryKey: ["ratings", fixtureId],
    queryFn: () => api.matchRatings(fixtureId!),
    enabled: !demoMode && Boolean(fixtureId),
    retry: false,
  });

  const data: MatchRatingsDto | undefined = demoMode ? demoRatings : ratingsQuery.data;

  const rateMutation = useMutation({
    mutationFn: ({ playerId, score }: { playerId: string; score: number }) =>
      api.ratePlayer(fixtureId!, playerId, score),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ratings", fixtureId] }),
  });

  function submitScore() {
    if (!selectedPlayer) return;
    if (demoMode) ratePlayer(selectedPlayer, draftScore);
    else rateMutation.mutate({ playerId: selectedPlayer, score: draftScore });
    setSelectedPlayer(null);
  }

  const myTeam = PL_TEAMS_BY_SLUG[teamSlug as keyof typeof PL_TEAMS_BY_SLUG];
  const opp = data
    ? PL_TEAMS_BY_SLUG[data.opponentSlug as keyof typeof PL_TEAMS_BY_SLUG]
    : null;

  const ratedCount = useMemo(
    () => data?.players.filter((p) => p.yourScore != null).length ?? 0,
    [data],
  );
  const totalPlayers = data?.players.length ?? 0;
  const complete = ratedCount === totalPlayers && totalPlayers > 0;

  if (!demoMode && matchesQuery.isLoading) {
    return <p className="text-sm text-muted">Loading matches…</p>;
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-dashed border-black/10 bg-white px-5 py-10 text-center">
        <p className="font-semibold">No finished matches to rate</p>
        <p className="mt-1 text-sm text-muted">
          Fan ratings unlock after full time for your club.
        </p>
      </div>
    );
  }

  const result = resultLabel(data);
  const homeSlug = data.isHome ? teamSlug : data.opponentSlug;
  const awaySlug = data.isHome ? data.opponentSlug : teamSlug;
  const homeShort = data.isHome
    ? (myTeam?.shortName ?? "HOME")
    : (opp?.shortName ?? data.opponentName.slice(0, 3).toUpperCase());
  const awayShort = data.isHome
    ? (opp?.shortName ?? data.opponentName.slice(0, 3).toUpperCase())
    : (myTeam?.shortName ?? "AWAY");
  const potmId = data.playerOfTheMatch?.playerId;

  return (
    <div className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
      {/* Match strip */}
      <div className="flex flex-wrap items-center gap-3 border-b border-black/[0.06] bg-[#f7f8fa] px-3 py-3 sm:px-4">
        <Link
          to="/my-club/fixtures"
          className="inline-flex items-center gap-0.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Link>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:gap-3">
          <Crest slug={homeSlug} size={28} />
          <p className="text-sm font-bold tabular-nums sm:text-base">
            {homeShort} {data.homeScore}–{data.awayScore} {awayShort}
          </p>
          <Crest slug={awaySlug} size={28} />
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2 text-xs sm:gap-3 sm:text-sm">
          <span className="text-muted">
            {formatMatchDay(data.kickoffAt)} · {data.isHome ? "HOME" : "AWAY"}
          </span>
          <span className={cn("font-semibold", result.className)}>{result.text}</span>
          <span className="font-bold tabular-nums text-ink">
            Avg {data.crowdAverage?.toFixed(1) ?? "—"}
          </span>
        </div>
      </div>

      {/* Title row */}
      <div className="border-b border-black/[0.06] px-4 pt-4 sm:px-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          {data.competition} · Full time
        </p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Match ratings
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {ratedCount}/{totalPlayers} rated
              {complete ? " · complete" : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRateMode(true);
              const first = data.players.find((p) => p.yourScore == null) ?? data.players[0];
              if (first) {
                setSelectedPlayer(first.playerId);
                setDraftScore(first.yourScore ?? 7.5);
              }
            }}
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-floodlight hover:underline"
          >
            Rate
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 h-[3px] w-28 rounded-full bg-floodlight" />
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-[minmax(0,1fr)_64px_64px] gap-2 border-b border-black/[0.05] px-4 py-2 sm:grid-cols-[minmax(0,1fr)_72px_72px] sm:px-5">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
          Player
        </span>
        <span className="text-center text-[10px] font-semibold uppercase tracking-wide text-muted">
          You
        </span>
        <span className="text-center text-[10px] font-semibold uppercase tracking-wide text-muted">
          Avg
        </span>
      </div>

      <ul>
        {data.players.map((p) => {
          const isMvp = potmId === p.playerId;
          return (
            <li
              key={p.playerId}
              className="grid cursor-pointer grid-cols-[minmax(0,1fr)_64px_64px] items-center gap-2 border-b border-black/[0.04] px-4 py-3 transition hover:bg-[#fafbfc] sm:grid-cols-[minmax(0,1fr)_72px_72px] sm:px-5"
              onClick={() => {
                setSelectedPlayer(p.playerId);
                setDraftScore(p.yourScore ?? 7.5);
                setRateMode(true);
              }}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <PlayerPhoto
                  name={p.name}
                  apiFootballId={p.apiFootballId}
                  size={40}
                  rounded="full"
                />
                <span className="w-5 shrink-0 pt-2 text-right text-xs tabular-nums text-muted">
                  {p.shirtNumber ?? "—"}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-sm font-bold text-ink sm:text-[15px]">
                      {p.name}
                    </p>
                    {isMvp && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-floodlight">
                        <Star className="h-3 w-3 fill-floodlight" />
                        MVP
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    {p.position ?? "—"} · XI
                  </p>
                </div>
              </div>

              <div className="text-center">
                <span
                  className={cn(
                    "text-lg font-extrabold tabular-nums sm:text-xl",
                    p.yourScore == null ? "text-muted/40" : ratingTone(p.yourScore),
                  )}
                >
                  {p.yourScore == null ? "—" : p.yourScore.toFixed(1)}
                </span>
              </div>

              <div className="text-center">
                <span
                  className={cn(
                    "text-base font-bold tabular-nums sm:text-lg",
                    p.average == null ? "text-muted" : ratingTone(p.average),
                  )}
                >
                  {p.average == null ? "—" : p.average.toFixed(1)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {rateMode && selectedPlayer && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-lg">
            <div className="mt-4 flex items-center gap-3">
              <PlayerPhoto
                name={data.players.find((p) => p.playerId === selectedPlayer)?.name ?? "Player"}
                apiFootballId={
                  data.players.find((p) => p.playerId === selectedPlayer)?.apiFootballId
                }
                size={56}
                rounded="full"
              />
              <div>
                <h3 className="text-lg font-semibold">Your rating</h3>
                <p className="text-sm text-muted">
                  {data.players.find((p) => p.playerId === selectedPlayer)?.name}
                </p>
              </div>
            </div>
            <p
              className={cn(
                "mt-4 text-center text-5xl font-extrabold tabular-nums",
                ratingTone(draftScore),
              )}
            >
              {draftScore.toFixed(1)}
            </p>
            <input
              type="range"
              min={1}
              max={10}
              step={0.25}
              value={draftScore}
              onChange={(e) => setDraftScore(Number(e.target.value))}
              className="mt-4 w-full accent-floodlight"
              list="rating-steps"
            />
            <datalist id="rating-steps">
              {SCORE_STEPS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <div className="mt-5 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  setSelectedPlayer(null);
                  setRateMode(false);
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  submitScore();
                  setRateMode(false);
                }}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
