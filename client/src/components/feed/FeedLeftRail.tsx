import { Crest } from "@/components/Crest";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { demoStandings } from "@/data/demo-fixtures";
import { cn, formatKickoff } from "@/lib/utils";
import { PL_TEAMS_BY_SLUG } from "@tribune/shared";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  CalendarDays,
  ChevronRight,
  Home,
  MessageCircle,
  Bell,
} from "lucide-react";
import { NavLink } from "react-router-dom";

function ordinal(n: number) {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

const sideLinks = [
  { to: "/dashboard", label: "Home", icon: Home, end: true },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/messages", label: "Messages", icon: MessageCircle },
  { to: "/bookmarks", label: "Saved", icon: Bookmark },
  { to: "/fixtures", label: "Matches today", icon: CalendarDays },
];

export function FeedLeftRail() {
  const user = useAuthStore((s) => s.user);
  const demoMode = useAuthStore((s) => s.demoMode);
  const slug = user?.teamSlug ?? "arsenal";
  const team = PL_TEAMS_BY_SLUG[slug as keyof typeof PL_TEAMS_BY_SLUG];

  const { data: standingsData } = useQuery({
    queryKey: ["standings"],
    queryFn: () => api.standings(),
    enabled: !demoMode,
  });

  const { data: fixturesData } = useQuery({
    queryKey: ["fixtures", slug, "upcoming"],
    queryFn: () => api.fixtures({ filter: "upcoming", teamSlug: slug }),
    enabled: !demoMode,
  });

  const standing =
    (!demoMode
      ? standingsData?.standings.find((r) => r.team.slug === slug)
      : demoStandings.find((r) => r.team.slug === slug)) ?? demoStandings[1];

  const nextFx = !demoMode ? fixturesData?.fixtures[0] : null;
  const nextKickoff = nextFx?.kickoffAt ?? "2026-09-13T15:00:00+01:00";
  const nextOppSlug =
    nextFx?.homeTeam.slug === slug ? nextFx.awayTeam.slug : nextFx?.homeTeam.slug ?? "newcastle-united";
  const nextOpp = PL_TEAMS_BY_SLUG[nextOppSlug as keyof typeof PL_TEAMS_BY_SLUG];
  return (
    <aside className="hidden w-[220px] shrink-0 flex-col gap-3 lg:flex xl:w-[240px]">
      <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="px-4 pb-3 pt-4">
          <div className="flex items-start gap-3">
            <Crest slug={slug} size={48} name={team?.name} />
            <div className="min-w-0 pt-0.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                Your club
              </p>
              <p className="truncate text-[15px] font-bold leading-tight">{team?.name ?? "Club"}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 border-t border-line pt-3 text-center">
            <div>
              <p className="text-base font-bold tabular-nums">{ordinal(standing.rank)}</p>
              <p className="text-[10px] text-muted">Pos</p>
            </div>
            <div className="border-x border-line">
              <p className="text-base font-bold tabular-nums">{standing.points}</p>
              <p className="text-[10px] text-muted">Pts</p>
            </div>
            <div>
              <p
                className={cn(
                  "text-base font-bold tabular-nums",
                  standing.goalDiff > 0 && "text-pitch",
                  standing.goalDiff < 0 && "text-attention",
                )}
              >
                {standing.goalDiff > 0 ? `+${standing.goalDiff}` : standing.goalDiff}
              </p>
              <p className="text-[10px] text-muted">GD</p>
            </div>
          </div>
        </div>

        <NavLink
          to="/fixtures"
          className="flex items-center gap-2 border-t border-line px-4 py-3 transition hover:bg-rail/50"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Next match
            </p>
            <p className="truncate text-xs font-semibold">
              {formatKickoff(nextKickoff)} · vs {nextOpp?.shortName ?? "TBC"}
            </p>
          </div>
          <Crest slug={nextOpp?.slug ?? "liverpool"} size={22} />
          <ChevronRight className="h-4 w-4 text-muted" />
        </NavLink>
      </div>

      <nav className="rounded-2xl border border-black/[0.04] bg-white p-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        {sideLinks.map((l) => {
          const Icon = l.icon;
          return (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn(
                  "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-rail/60 hover:text-ink",
                  isActive && "bg-rail/80 text-ink",
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r bg-attention" />
                  )}
                  <Icon className="h-[18px] w-[18px]" />
                  {l.label}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="px-2 pt-2 text-[11px] leading-relaxed text-muted/80">
        <p>© 2026 Tribune</p>
        <p className="mt-1 flex flex-wrap gap-x-2">
          <span>About</span>
          <span>Terms</span>
          <span>Privacy</span>
          <span>Help</span>
        </p>
      </div>
    </aside>
  );
}
