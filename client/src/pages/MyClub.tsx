import { Crest } from "@/components/Crest";
import { MyClubOverview } from "@/components/my-club/Overview";
import { arsenalOverview } from "@/data/arsenal-overview";
import { cn } from "@/lib/utils";
import { PL_TEAMS_BY_SLUG } from "@tribune/shared";
import { NavLink, Outlet, useLocation } from "react-router-dom";

const tabs = [
  { to: "/my-club", label: "Overview", end: true },
  { to: "/my-club/table", label: "Table" },
  { to: "/my-club/fixtures", label: "Fixtures" },
  { to: "/my-club/transfers", label: "In & Out" },
  { to: "/my-club/terrace", label: "Terrace" },
  { to: "/my-club/ratings", label: "Ratings" },
  { to: "/my-club/news", label: "News" },
];

export function MyClubLayout() {
  const { pathname } = useLocation();
  const isOverview = pathname === "/my-club";
  const data = arsenalOverview;
  const team = PL_TEAMS_BY_SLUG[data.teamSlug];
  const { clubStats: s } = data;

  return (
    <div>
      {/* Club strip — Tribuna-style */}
      <div className="mb-1 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/[0.06] bg-white px-4 py-3.5 shadow-sm sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Crest slug={data.teamSlug} name={team?.name} size={44} />
          <div className="min-w-0">
            <p className="text-overline">{data.competitionLabel}</p>
            <p className="truncate text-lg font-extrabold tracking-tight text-ink sm:text-xl">
              {team?.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:gap-x-7">
          <Stat label="Position" value={`${s.position}º`} />
          <Stat label="Points" value={String(s.points)} />
          <Stat label="W-D-L" value={`${s.won}-${s.drawn}-${s.lost}`} />
          <Stat label="GD" value={s.gd > 0 ? `+${s.gd}` : String(s.gd)} />
        </div>
      </div>

      <div className="mb-4 flex gap-0 overflow-x-auto border-b border-black/[0.08]">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                "whitespace-nowrap px-3.5 py-3 text-sm font-semibold text-muted transition-colors hover:text-ink",
                isActive && "border-b-2 border-attention font-bold text-ink",
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </div>

      {isOverview ? <MyClubOverview /> : <Outlet />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-right">
      <p className="text-overline">{label}</p>
      <p className="mt-0.5 text-lg font-extrabold tabular-nums leading-none tracking-tight text-ink sm:text-xl">
        {value}
      </p>
    </div>
  );
}

export function StubPanel({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-black/10 bg-white px-5 py-10 text-center shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{body}</p>
    </div>
  );
}
