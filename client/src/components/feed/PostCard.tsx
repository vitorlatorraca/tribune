import { api } from "@/api/client";
import { Crest } from "@/components/Crest";
import { UserAvatar } from "@/components/UserAvatar";
import { useAuthStore } from "@/stores/auth";
import { useDemoFeedStore } from "@/stores/feed";
import { cn } from "@/lib/utils";
import type { FeedPost } from "@tribune/shared";
import { PL_TEAMS_BY_SLUG } from "@tribune/shared";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Repeat2,
  Share2,
  BarChart2,
} from "lucide-react";
import { Link } from "react-router-dom";

function teamLabel(slug: string) {
  const t = PL_TEAMS_BY_SLUG[slug as keyof typeof PL_TEAMS_BY_SLUG];
  return t?.shortName ?? slug.slice(0, 3).toUpperCase();
}

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)} m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} d`;
}

function ScoreboardCard({ post }: { post: FeedPost }) {
  const sb = post.metadata?.scoreboard;
  if (!sb) return null;
  const live = sb.status === "live";

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-line bg-[#f8f9fb]">
      <div className="flex items-center justify-between border-b border-line px-3 py-2 text-xs text-muted">
        <span>{sb.competition}</span>
        {live ? (
          <span className="rounded-md bg-attention/15 px-1.5 py-0.5 font-semibold text-attention">
            LIVE {sb.minute != null ? `${sb.minute}'` : ""}
          </span>
        ) : (
          <span className="font-semibold">FT</span>
        )}
      </div>
      <div className="flex items-center justify-center gap-4 px-4 py-4">
        <div className="flex flex-col items-center gap-1">
          <Crest slug={sb.homeSlug} size={36} />
          <span className="text-xs font-semibold">{teamLabel(sb.homeSlug)}</span>
        </div>
        <p className="text-score text-score-md">
          {sb.homeScore}
          <span className="mx-1.5 font-semibold text-muted/50">–</span>
          {sb.awayScore}
        </p>
        <div className="flex flex-col items-center gap-1">
          <Crest slug={sb.awaySlug} size={36} />
          <span className="text-xs font-semibold">{teamLabel(sb.awaySlug)}</span>
        </div>
      </div>
    </div>
  );
}

function QuoteCard({ post }: { post: FeedPost }) {
  const q = post.metadata?.quote;
  if (!q) return null;
  return (
    <div className="mt-3 rounded-xl border border-line bg-[#f8f9fb] px-4 py-3">
      <p className="text-sm font-semibold leading-snug">{q.title}</p>
      <p className="mt-1 text-xs text-muted">{q.source}</p>
    </div>
  );
}

function PollBlock({
  post,
  onVote,
}: {
  post: FeedPost;
  onVote: (index: number) => void;
}) {
  if (!post.pollOptions) return null;
  const counts = post.metadata?.pollCounts ?? post.pollOptions.map(() => 0);
  const total = counts.reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="mt-3 space-y-2">
      {post.pollOptions.map((opt, i) => {
        const pct = Math.round((counts[i] / total) * 100);
        const voted = post.pollVoteIndex === i;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onVote(i)}
            className={cn(
              "relative w-full overflow-hidden rounded-xl border px-3 py-2.5 text-left text-sm transition",
              voted ? "border-floodlight bg-floodlight/5" : "border-line hover:border-floodlight/40",
            )}
          >
            <div
              className="absolute inset-y-0 left-0 bg-floodlight/10"
              style={{ width: `${pct}%` }}
            />
            <div className="relative flex items-center justify-between gap-2">
              <span className="font-medium">{opt}</span>
              <span className="text-xs tabular-nums text-muted">{pct}%</span>
            </div>
          </button>
        );
      })}
      <p className="text-xs text-muted">{total} votes</p>
    </div>
  );
}

export function PostCard({
  post,
  onMutate,
}: {
  post: FeedPost;
  onMutate?: () => void;
}) {
  const demoMode = useAuthStore((s) => s.demoMode);
  const demoLike = useDemoFeedStore((s) => s.toggleLike);
  const demoBookmark = useDemoFeedStore((s) => s.toggleBookmark);
  const demoVote = useDemoFeedStore((s) => s.votePoll);

  async function like() {
    if (demoMode) demoLike(post.id);
    else await api.toggleLike(post.id);
    onMutate?.();
  }

  async function bookmark() {
    if (demoMode) demoBookmark(post.id);
    else await api.toggleBookmark(post.id);
    onMutate?.();
  }

  async function vote(index: number) {
    if (demoMode) demoVote(post.id, index);
    else await api.votePoll(post.id, index);
    onMutate?.();
  }

  const views = Math.max(120, post.likeCount * 37 + post.id.length * 40);
  const replies = Math.max(2, Math.floor(post.likeCount / 8));
  const reposts = Math.max(1, Math.floor(post.likeCount / 12));

  return (
    <article className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <header className="flex items-start gap-3">
        <Link to={`/profile/${post.author.handle}`}>
          <UserAvatar
            name={post.author.displayName}
            avatarUrl={post.author.avatarUrl}
            size={44}
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <Link
              to={`/profile/${post.author.handle}`}
              className="text-[15px] font-bold hover:underline"
            >
              {post.author.displayName}
            </Link>
            {post.author.role === "journalist" && (
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-floodlight text-[8px] text-white">
                ✓
              </span>
            )}
            <span className="text-sm text-muted">@{post.author.handle}</span>
            <span className="text-muted">·</span>
            <span className="text-sm text-muted">{relativeTime(post.createdAt)}</span>
          </div>
          {post.author.teamSlug && (
            <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-muted">
              <Crest slug={post.author.teamSlug} size={12} />
              {post.author.teamShortName}
            </div>
          )}
        </div>
      </header>

      <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">
        {post.body}
      </p>

      {post.kind === "scoreboard" && <ScoreboardCard post={post} />}
      {post.kind === "quote" && <QuoteCard post={post} />}
      {post.kind === "poll" && <PollBlock post={post} onVote={vote} />}
      {post.imageUrl && (
        <img
          src={post.imageUrl}
          alt=""
          className="mt-3 max-h-[420px] w-full rounded-2xl object-cover"
        />
      )}

      <footer className="mt-3 flex items-center justify-between gap-1 text-muted">
        <Action icon={MessageCircle} count={replies} label="Reply" />
        <Action icon={Repeat2} count={reposts} label="Repost" />
        <button
          type="button"
          onClick={like}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] transition hover:bg-rail",
            post.likedByMe && "text-attention",
          )}
        >
          <Heart className={cn("h-[18px] w-[18px]", post.likedByMe && "fill-current")} />
          {formatCount(post.likeCount)}
        </button>
        <Action icon={BarChart2} count={views} label="Views" />
        <div className="flex items-center">
          <button
            type="button"
            onClick={bookmark}
            className={cn(
              "rounded-lg p-1.5 transition hover:bg-rail",
              post.bookmarkedByMe && "text-floodlight",
            )}
            aria-label="Save"
          >
            <Bookmark className={cn("h-[18px] w-[18px]", post.bookmarkedByMe && "fill-current")} />
          </button>
          <button
            type="button"
            className="rounded-lg p-1.5 transition hover:bg-rail"
            aria-label="Share"
            disabled
          >
            <Share2 className="h-[18px] w-[18px]" />
          </button>
        </div>
      </footer>
    </article>
  );
}

function formatCount(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

function Action({
  icon: Icon,
  count,
  label,
}: {
  icon: typeof MessageCircle;
  count: number;
  label: string;
}) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] transition hover:bg-rail"
      aria-label={label}
      disabled
    >
      <Icon className="h-[18px] w-[18px]" />
      {formatCount(count)}
    </button>
  );
}
