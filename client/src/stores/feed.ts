import { seedFeedPosts } from "@/data/demo-club-content";
import type { FeedPost, FeedTab, PostMetadata } from "@tribune/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface FeedState {
  posts: FeedPost[];
  reset: () => void;
  list: (tab: FeedTab, viewerTeamSlug: string | null) => FeedPost[];
  create: (input: {
    body: string;
    kind: "text" | "poll" | "scoreboard";
    pollOptions?: string[];
    scoreboard?: PostMetadata["scoreboard"];
    author: FeedPost["author"];
  }) => FeedPost;
  toggleLike: (postId: string) => void;
  toggleBookmark: (postId: string) => void;
  votePoll: (postId: string, optionIndex: number) => void;
  toggleFollow: (handle: string) => void;
  bookmarks: () => FeedPost[];
}

export const useDemoFeedStore = create<FeedState>()(
  persist(
    (set, get) => ({
      posts: seedFeedPosts(),
      reset: () => set({ posts: seedFeedPosts() }),
      list: (tab, viewerTeamSlug) => {
        const all = [...get().posts].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        if (tab === "following") {
          return all.filter((p) => p.author.following);
        }
        if (tab === "terrace" && viewerTeamSlug) {
          return all.filter((p) => p.author.teamSlug === viewerTeamSlug);
        }
        if (tab === "journalists") {
          return all.filter((p) => p.author.role === "journalist" || p.author.role === "admin");
        }
        return all;
      },
      create: ({ body, kind, pollOptions, scoreboard, author }) => {
        const post: FeedPost = {
          id: `local-${crypto.randomUUID()}`,
          kind,
          body,
          imageUrl: null,
          pollOptions: pollOptions ?? null,
          metadata: scoreboard
            ? { scoreboard }
            : pollOptions
              ? { pollCounts: pollOptions.map(() => 0) }
              : null,
          likeCount: 0,
          createdAt: new Date().toISOString(),
          likedByMe: false,
          bookmarkedByMe: false,
          pollVoteIndex: null,
          author,
        };
        set({ posts: [post, ...get().posts] });
        return post;
      },
      toggleLike: (postId) => {
        set({
          posts: get().posts.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  likedByMe: !p.likedByMe,
                  likeCount: p.likedByMe ? Math.max(0, p.likeCount - 1) : p.likeCount + 1,
                }
              : p,
          ),
        });
      },
      toggleBookmark: (postId) => {
        set({
          posts: get().posts.map((p) =>
            p.id === postId ? { ...p, bookmarkedByMe: !p.bookmarkedByMe } : p,
          ),
        });
      },
      votePoll: (postId, optionIndex) => {
        set({
          posts: get().posts.map((p) => {
            if (p.id !== postId || !p.metadata?.pollCounts) return p;
            const counts = [...p.metadata.pollCounts];
            if (p.pollVoteIndex != null) counts[p.pollVoteIndex] = Math.max(0, (counts[p.pollVoteIndex] ?? 0) - 1);
            counts[optionIndex] = (counts[optionIndex] ?? 0) + 1;
            return {
              ...p,
              pollVoteIndex: optionIndex,
              metadata: { ...p.metadata, pollCounts: counts },
            };
          }),
        });
      },
      toggleFollow: (handle) => {
        set({
          posts: get().posts.map((p) =>
            p.author.handle === handle
              ? { ...p, author: { ...p.author, following: !p.author.following } }
              : p,
          ),
        });
      },
      bookmarks: () => get().posts.filter((p) => p.bookmarkedByMe),
    }),
    {
      name: "tribune-feed",
      version: 6,
      migrate: () => ({ posts: seedFeedPosts() }),
    },
  ),
);
