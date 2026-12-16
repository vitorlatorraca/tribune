import { api } from "@/api/client";
import { ComposeBox } from "@/components/feed/ComposeBox";
import { FeedLeftRail } from "@/components/feed/FeedLeftRail";
import { FeedRightRail } from "@/components/feed/FeedRightRail";
import { PostCard } from "@/components/feed/PostCard";
import { useAuthStore } from "@/stores/auth";
import { useDemoFeedStore } from "@/stores/feed";
import { cn } from "@/lib/utils";
import type { FeedPost, FeedTab } from "@tribune/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

const TABS: { id: FeedTab; label: string }[] = [
  { id: "for-you", label: "For you" },
  { id: "following", label: "Following" },
  { id: "terrace", label: "Terrace" },
  { id: "journalists", label: "Journalists" },
];

export function FeedPage() {
  const [tab, setTab] = useState<FeedTab>("for-you");
  const demoMode = useAuthStore((s) => s.demoMode);
  const user = useAuthStore((s) => s.user);
  const demoList = useDemoFeedStore((s) => s.list);
  const demoPosts = useDemoFeedStore((s) => s.posts);
  const queryClient = useQueryClient();

  const feedQuery = useQuery({
    queryKey: ["feed", tab],
    queryFn: () => api.feed(tab),
    enabled: !demoMode,
    retry: false,
  });

  const posts: FeedPost[] = useMemo(() => {
    if (demoMode) return demoList(tab, user?.teamSlug ?? null);
    return feedQuery.data?.posts ?? [];
  }, [demoMode, demoList, demoPosts, tab, user?.teamSlug, feedQuery.data]);

  function refresh() {
    if (demoMode) return;
    queryClient.invalidateQueries({ queryKey: ["feed"] });
  }

  return (
    <div className="flex justify-center gap-4 xl:gap-5">
      <FeedLeftRail />

      <div className="min-w-0 w-full max-w-[600px] flex-1">
        <div className="mb-3 flex gap-1 overflow-x-auto rounded-2xl border border-black/[0.04] bg-white px-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "relative flex-1 whitespace-nowrap px-3 py-3 text-sm font-semibold text-muted transition",
                tab === t.id && "text-ink",
              )}
            >
              {t.label}
              {tab === t.id && (
                <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-attention" />
              )}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <ComposeBox onPosted={refresh} />

          {!demoMode && feedQuery.isLoading && (
            <p className="py-8 text-center text-sm text-muted">Loading terrace…</p>
          )}

          {!demoMode && feedQuery.isError && (
            <div className="rounded-2xl border border-attention/30 bg-attention/5 px-4 py-3 text-sm text-attention">
              <p>{(feedQuery.error as Error).message}</p>
              <button
                type="button"
                className="mt-2 font-semibold underline"
                onClick={() => feedQuery.refetch()}
              >
                Try again
              </button>
            </div>
          )}

          {posts.length === 0 && !feedQuery.isLoading && !feedQuery.isError ? (
            <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center">
              <p className="font-semibold">Nothing here yet</p>
              <p className="mt-1 text-sm text-muted">Be the first on the terrace — compose above.</p>
            </div>
          ) : (
            posts.map((post) => <PostCard key={post.id} post={post} onMutate={refresh} />)
          )}
        </div>
      </div>

      <FeedRightRail />
    </div>
  );
}
