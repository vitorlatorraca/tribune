import { Crest } from "@/components/Crest";
import { UserAvatar } from "@/components/UserAvatar";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";
import { PL_TEAMS_BY_SLUG } from "@tribune/shared";
import {
  Bell,
  Bookmark,
  CalendarDays,
  Home,
  Moon,
  Newspaper,
  Repeat2,
  Search,
  Users,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

const mobileLinks = [
  { to: "/", label: "Home", icon: Home },
  { to: "/dashboard", label: "Feed", icon: Users },
  { to: "/transfers", label: "Transfers", icon: Repeat2 },
  { to: "/my-club", label: "My Club", icon: Newspaper },
  { to: "/fixtures", label: "Fixtures", icon: CalendarDays },
];

function TribuneMark() {
  return (
    <NavLink to="/" className="flex items-center gap-2 shrink-0">
      <span className="relative flex h-7 w-7 items-center justify-center" aria-hidden>
        <span className="absolute left-0.5 top-1.5 h-0 w-0 border-y-[6px] border-y-transparent border-l-[9px] border-l-attention" />
        <span className="absolute left-2.5 top-1.5 h-0 w-0 border-y-[6px] border-y-transparent border-l-[9px] border-l-floodlight" />
      </span>
      <span className="text-[17px] font-extrabold tracking-[0.04em] text-ink">TRIBUNE</span>
    </NavLink>
  );
}

export function AppShell() {
  const user = useAuthStore((s) => s.user);
  const logoutLocal = useAuthStore((s) => s.logoutLocal);
  const demoMode = useAuthStore((s) => s.demoMode);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHub =
    pathname === "/dashboard" ||
    pathname.startsWith("/my-club") ||
    pathname.startsWith("/profile");
  const team = user?.teamSlug
    ? PL_TEAMS_BY_SLUG[user.teamSlug as keyof typeof PL_TEAMS_BY_SLUG]
    : null;

  return (
    <div
      className={cn(
        "min-h-dvh pb-20 md:pb-0",
        pathname === "/transfers" || pathname === "/my-club/transfers"
          ? "bg-[#F8FAFC]"
          : isHub
            ? "bg-[#f3f4f6]"
            : "bg-paper",
      )}
    >
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur-md">
        <div
          className={cn(
            "mx-auto flex h-[58px] items-center gap-4 px-4",
            isHub ? "max-w-[1280px]" : "max-w-6xl",
          )}
        >
          <TribuneMark />

          <nav className="ml-2 hidden items-center gap-0 sm:flex">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                cn(
                  "border-b-2 border-transparent px-3 py-4 text-sm font-medium text-muted hover:text-ink",
                  isActive && "border-attention text-ink",
                )
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/transfers"
              className={({ isActive }) =>
                cn(
                  "border-b-2 border-transparent px-3 py-4 text-sm font-medium text-muted hover:text-ink",
                  isActive && "border-attention text-ink",
                )
              }
            >
              Transfers
            </NavLink>
            <NavLink
              to="/fixtures"
              className={({ isActive }) =>
                cn(
                  "border-b-2 border-transparent px-3 py-4 text-sm font-medium text-muted hover:text-ink",
                  isActive && "border-attention text-ink",
                )
              }
            >
              Fixtures
            </NavLink>
            <NavLink
              to="/my-club"
              className={({ isActive }) =>
                cn(
                  "border-b-2 border-transparent px-3 py-4 text-sm font-medium text-muted hover:text-ink",
                  isActive && "border-attention text-ink",
                )
              }
            >
              My Club
            </NavLink>
            <NavLink
              to={user ? `/profile/${user.handle}` : "/login"}
              className={({ isActive }) =>
                cn(
                  "border-b-2 border-transparent px-3 py-4 text-sm font-medium text-muted hover:text-ink",
                  isActive && "border-attention text-ink",
                )
              }
            >
              Profile
            </NavLink>
          </nav>

          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
            <label className="relative hidden max-w-md flex-1 md:block lg:max-w-lg">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                placeholder="Search Tribune"
                className="w-full rounded-full border-0 bg-[#eef0f3] py-2.5 pl-10 pr-14 text-sm outline-none placeholder:text-muted focus:ring-2 focus:ring-floodlight/20"
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-muted shadow-sm">
                ⌘K
              </kbd>
            </label>

            <button
              type="button"
              className="hidden rounded-full p-2 text-muted hover:bg-[#eef0f3] sm:inline-flex"
              aria-label="Theme"
            >
              <Moon className="h-4 w-4" />
            </button>
            <NavLink
              to="/notifications"
              className="rounded-full p-2 text-muted hover:bg-[#eef0f3]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </NavLink>
            <NavLink
              to="/bookmarks"
              className="hidden rounded-full p-2 text-muted hover:bg-[#eef0f3] sm:inline-flex"
              aria-label="Saved"
            >
              <Bookmark className="h-4 w-4" />
            </NavLink>

            {team && (
              <div className="hidden items-center gap-1.5 lg:flex">
                <Crest slug={team.slug} size={22} />
              </div>
            )}

            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full"
              onClick={() => navigate(user ? `/profile/${user.handle}` : "/login")}
              aria-label="Account"
            >
              <UserAvatar
                name={user?.displayName ?? "T"}
                avatarUrl={user?.avatarUrl}
                size={36}
              />
            </button>

            <button
              type="button"
              className="hidden text-[11px] text-muted underline xl:inline"
              onClick={async () => {
                if (!demoMode) {
                  try {
                    await api.logout();
                  } catch {
                    /* session may already be gone */
                  }
                }
                logoutLocal();
                navigate("/");
              }}
            >
              {demoMode ? "Exit demo" : "Log out"}
            </button>
          </div>
        </div>
      </header>

      <main
        className={cn(
          "mx-auto px-3 py-4 sm:px-4",
          isHub ? "max-w-[1280px]" : "max-w-6xl py-5",
        )}
      >
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur md:hidden safe-pb">
        <ul className="grid grid-cols-5">
          {mobileLinks.map((l) => {
            const Icon = l.icon;
            return (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  className={({ isActive }) =>
                    cn(
                      "flex flex-col items-center gap-0.5 px-1 py-2 text-[10px] font-medium text-muted",
                      isActive && "text-floodlight",
                    )
                  }
                >
                  <Icon className="h-5 w-5" />
                  {l.label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
