import { api } from "@/api/client";
import { PostCard } from "@/components/feed/PostCard";
import { useAuthStore } from "@/stores/auth";
import { useDemoFeedStore } from "@/stores/feed";
import type { FeedPost } from "@tribune/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export function BookmarksPage() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const demoPosts = useDemoFeedStore((s) => s.posts);
  const queryClient = useQueryClient();

  const bookmarksQuery = useQuery({
    queryKey: ["bookmarks"],
    queryFn: api.bookmarks,
    enabled: !demoMode,
    retry: false,
  });

  const posts: FeedPost[] = demoMode
    ? demoPosts.filter((p) => p.bookmarkedByMe)
    : (bookmarksQuery.data?.posts ?? []);

  function refresh() {
    if (demoMode) return;
    queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
    queryClient.invalidateQueries({ queryKey: ["feed"] });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-page-title">Bookmarks</h1>
      <p className="mt-1 text-sm text-muted">Posts you've saved from the terrace.</p>

      {!demoMode && bookmarksQuery.isLoading && (
        <p className="mt-6 text-center text-sm text-muted">Loading bookmarks…</p>
      )}

      <div className="mt-5 space-y-4">
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white/70 px-5 py-10 text-center">
            <p className="font-semibold">No bookmarks yet</p>
            <p className="mt-1 text-sm text-muted">
              Tap the bookmark icon on any post in the Feed to save it here.
            </p>
          </div>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} onMutate={refresh} />)
        )}
      </div>
    </div>
  );
}
