import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth";
import {
  ArrowLeftRight,
  Bookmark,
  CalendarDays,
  MessagesSquare,
  Newspaper,
  PenLine,
  Shield,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

interface HubEntry {
  to: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

/** Every entry points at a route that already exists in the app. */
const ENTRIES: HubEntry[] = [
  {
    to: "/dashboard",
    title: "Social feed",
    description: "Posts from the terrace, polls and scoreboards.",
    icon: Users,
  },
  {
    to: "/transfers",
    title: "Vai e Vem — Transfers",
    description:
      "The full transfer window: arrivals, departures, rumours, fees and club-by-club spend. Filter and vote buy or sell.",
    icon: ArrowLeftRight,
  },
  {
    to: "/fixtures",
    title: "Fixtures",
    description: "Matches, results and the league table.",
    icon: CalendarDays,
  },
  {
    to: "/my-club",
    title: "My Club",
    description: "Your club hub: table, fixtures and club feed.",
    icon: Shield,
  },
  {
    to: "/my-club/terrace",
    title: "Terrace",
    description: "Club discussion topics and replies.",
    icon: MessagesSquare,
  },
  {
    to: "/my-club/ratings",
    title: "Fan ratings",
    description: "Rate your players after every match.",
    icon: Star,
  },
  {
    to: "/my-club/news",
    title: "Club news",
    description: "Stories from fan journalists.",
    icon: Newspaper,
  },
  {
    to: "/journalist",
    title: "Journalist desk",
    description: "Apply to write, or publish if approved.",
    icon: PenLine,
  },
  {
    to: "/bookmarks",
    title: "Bookmarks",
    description: "Posts you saved for later.",
    icon: Bookmark,
  },
];

/**
 * App-style home hub: opening Tribune lands here and the user picks where to
 * go — social feed, transfers, fixtures and the rest — instead of being
 * dropped straight into the feed (or a login wall).
 */
export function HomePage() {
  const user = useAuthStore((s) => s.user);
  const demoMode = useAuthStore((s) => s.demoMode);
  const enterDemo = useAuthStore((s) => s.enterDemo);
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh bg-paper">
      <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6">
        <header className="flex items-center justify-between gap-3">
          <p className="font-display text-3xl italic tracking-tight">Tribune</p>
          {user ? (
            <Link
              to={`/profile/${user.handle}`}
              className="text-sm font-medium text-muted underline"
            >
              @{user.handle}
              {demoMode ? " (demo)" : ""}
            </Link>
          ) : (
            <div className="flex gap-2">
              <Link to="/login">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link to="/signup">
                <Button>Sign up</Button>
              </Link>
            </div>
          )}
        </header>

        <div className="mt-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-muted">
            Premier League 2026–27
          </p>
          <h1 className="mt-2 font-display text-4xl italic leading-tight sm:text-5xl">
            {user ? `Welcome back, ${user.displayName}.` : "The digital terrace."}
          </h1>
          <p className="mt-3 text-base text-muted sm:text-lg">
            {user
              ? "Where to today — the feed, the transfer window, or your club?"
              : "The newspaper that talks back. Pick where to start; create an account to post, vote and rate."}
          </p>
          {!user && (
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/signup">
                <Button>Join your club</Button>
              </Link>
              <Button
                variant="secondary"
                onClick={() => {
                  enterDemo("arsenal");
                  navigate("/");
                }}
              >
                Explore in demo mode
              </Button>
            </div>
          )}
        </div>

        <nav aria-label="Tribune sections" className="mt-10">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {ENTRIES.map((entry) => {
              const Icon = entry.icon;
              const target = user ? entry.to : "/login";
              return (
                <li key={entry.to}>
                  <Link
                    to={target}
                    data-testid="hub-entry"
                    className="flex h-full flex-col rounded-2xl border border-black/[0.04] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-attention/40 hover:shadow-[0_4px_14px_rgba(16,24,40,0.07)] focus-visible:outline-2 focus-visible:outline-attention active:scale-[0.99] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-5"
                  >
                    <Icon className="h-6 w-6 text-floodlight" aria-hidden />
                    <span className="mt-3 font-semibold text-ink">{entry.title}</span>
                    <span className="mt-1 text-sm text-muted">{entry.description}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {!user && (
          <p className="mt-6 text-sm text-muted">
            Tapping a section asks you to log in first — or explore everything in demo mode, no
            account needed.
          </p>
        )}
      </div>
    </div>
  );
}
