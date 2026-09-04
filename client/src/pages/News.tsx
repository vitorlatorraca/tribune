import { api } from "@/api/client";
import { Crest } from "@/components/Crest";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/stores/auth";
import { useCommunityStore } from "@/stores/community";
import { formatKickoff } from "@/lib/utils";
import type { NewsArticleDto } from "@tribune/shared";
import { PL_TEAMS_BY_SLUG } from "@tribune/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { Link, useParams } from "react-router-dom";

export function MyClubNewsPage() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const clubSlug = useAuthStore((s) => s.user?.teamSlug) ?? null;
  const teamSlug = clubSlug ?? "arsenal";
  const news = useCommunityStore((s) => s.news);

  const query = useQuery({
    queryKey: ["news", teamSlug],
    queryFn: () => api.news(teamSlug),
    enabled: !demoMode,
    retry: false,
  });

  const articles: NewsArticleDto[] = demoMode
    ? clubSlug
      ? news.filter((n) => n.team.slug === clubSlug)
      : news
    : (query.data?.articles ?? []);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Journalist-authored articles for your club.{" "}
        <Link to="/journalist" className="text-floodlight underline">
          Apply to write
        </Link>
      </p>

      {!demoMode && query.isLoading && (
        <p className="text-sm text-muted">Loading news…</p>
      )}

      <div className="space-y-3">
        {articles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white/70 px-5 py-10 text-center">
            <p className="font-semibold">No stories yet</p>
            <p className="mt-1 text-sm text-muted">Approved journalists will publish here.</p>
          </div>
        ) : (
          articles.map((a) => (
            <Link
              key={a.id}
              to={`/news/${a.slug}`}
              className="block rounded-2xl border border-line bg-white p-5 transition hover:border-floodlight/40"
            >
              <div className="flex items-center gap-2 text-xs text-muted">
                <Crest slug={a.team.slug} size={16} />
                <span>{a.team.shortName}</span>
                <span>·</span>
                <span>{a.publishedAt ? formatKickoff(a.publishedAt) : ""}</span>
              </div>
              <h3 className="mt-2 text-lg font-semibold leading-snug">{a.title}</h3>
              {a.excerpt && (
                <p className="mt-2 text-sm leading-relaxed text-muted">{a.excerpt}</p>
              )}
              <p className="mt-3 text-xs font-medium text-floodlight">
                By {a.author.displayName}
              </p>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

export function NewsArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const demoMode = useAuthStore((s) => s.demoMode);
  const news = useCommunityStore((s) => s.news);

  const query = useQuery({
    queryKey: ["news-article", slug],
    queryFn: () => api.newsArticle(slug!),
    enabled: !demoMode && Boolean(slug),
    retry: false,
  });

  const article = demoMode
    ? news.find((n) => n.slug === slug)
    : query.data?.article;

  if (!article) {
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">Article not found</p>
        <Link to="/my-club/news" className="mt-2 inline-block text-floodlight underline">
          Back to news
        </Link>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-2xl">
      <Link to="/my-club/news" className="text-sm text-floodlight hover:underline">
        ← Club news
      </Link>
      <div className="mt-4 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs text-muted">
          <Crest slug={article.team.slug} size={18} />
          <span>{article.team.name}</span>
          <span>·</span>
          <span>{article.publishedAt ? formatKickoff(article.publishedAt) : ""}</span>
        </div>
        <h1 className="mt-3 font-display text-4xl italic leading-tight">{article.title}</h1>
        <p className="mt-3 text-sm text-muted">By {article.author.displayName}</p>
        {article.excerpt && (
          <p className="mt-4 text-base leading-relaxed text-ink/80">{article.excerpt}</p>
        )}
        <div className="mt-6 space-y-4 whitespace-pre-wrap text-[15px] leading-7 text-ink">
          {article.body}
        </div>
      </div>
    </article>
  );
}

export function JournalistPage() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const journalistApp = useCommunityStore((s) => s.journalistApp);
  const applyJournalist = useCommunityStore((s) => s.applyJournalist);
  const publishNews = useCommunityStore((s) => s.publishNews);
  const queryClient = useQueryClient();

  const [pitch, setPitch] = useState("");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const deskQuery = useQuery({
    queryKey: ["journalist-desk"],
    queryFn: api.journalistDesk,
    enabled: !demoMode,
    retry: false,
  });

  const isJournalist =
    user?.role === "journalist" ||
    user?.role === "admin" ||
    (!demoMode && deskQuery.data?.role === "journalist");

  const application = demoMode ? journalistApp : deskQuery.data?.application;

  const applyMutation = useMutation({
    mutationFn: () => api.applyJournalist({ pitch }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journalist-desk"] });
      setPitch("");
      setMessage("Application submitted — awaiting admin approval.");
    },
    onError: (err: Error) => setMessage(err.message),
  });

  const publishMutation = useMutation({
    mutationFn: () => api.publishNews({ title, excerpt, body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
      setTitle("");
      setExcerpt("");
      setBody("");
      setMessage("Article published.");
    },
    onError: (err: Error) => setMessage(err.message),
  });

  function submitApply(e: FormEvent) {
    e.preventDefault();
    if (!user?.teamSlug) return;
    if (demoMode) {
      const team = PL_TEAMS_BY_SLUG[user.teamSlug as keyof typeof PL_TEAMS_BY_SLUG];
      applyJournalist(pitch, user.teamSlug, team?.name ?? user.teamSlug);
      setPitch("");
      setMessage("Application submitted (demo) — pending approval.");
      return;
    }
    applyMutation.mutate();
  }

  function submitPublish(e: FormEvent) {
    e.preventDefault();
    if (!user?.teamSlug) return;
    if (demoMode) {
      const team = PL_TEAMS_BY_SLUG[user.teamSlug as keyof typeof PL_TEAMS_BY_SLUG];
      publishNews({
        title,
        excerpt: excerpt || body.slice(0, 180),
        body,
        author: {
          id: user.id,
          handle: user.handle,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
        },
        team: {
          id: user.teamId ?? "demo",
          slug: user.teamSlug,
          name: team?.name ?? user.teamSlug,
          shortName: team?.shortName ?? "CLB",
        },
      });
      // Promote to journalist locally for demo publishing
      setUser({ ...user, role: "journalist" });
      setTitle("");
      setExcerpt("");
      setBody("");
      setMessage("Article published (demo).");
      return;
    }
    publishMutation.mutate();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl italic">Journalist desk</h1>
        <p className="mt-1 text-sm text-muted">
          Apply → admin approve → publish team-scoped articles.
        </p>
      </div>

      {message && (
        <p className="rounded-xl border border-floodlight/20 bg-floodlight/5 px-4 py-3 text-sm text-floodlight">
          {message}
        </p>
      )}

      {!isJournalist && (
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-semibold">Apply to write</h2>
          {application ? (
            <p className="mt-3 text-sm text-muted">
              Status: <span className="font-semibold capitalize text-ink">{application.status}</span>
              {" · "}
              {application.teamName}
            </p>
          ) : (
            <form onSubmit={submitApply} className="mt-3 space-y-3">
              <textarea
                className="min-h-28 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-floodlight"
                placeholder="Pitch your beat (min 40 chars) — why you should cover this club…"
                value={pitch}
                onChange={(e) => setPitch(e.target.value)}
                minLength={40}
                required
              />
              <Button type="submit" disabled={applyMutation.isPending}>
                Submit application
              </Button>
            </form>
          )}
          {demoMode && (
            <p className="mt-3 text-xs text-muted">
              Demo tip: after applying, publish below once — it promotes you to journalist locally.
            </p>
          )}
        </section>
      )}

      {(isJournalist || demoMode) && (
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-semibold">Publish article</h2>
          <form onSubmit={submitPublish} className="mt-3 space-y-3">
            <Input
              placeholder="Headline"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              minLength={5}
            />
            <Input
              placeholder="Excerpt (optional)"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
            />
            <textarea
              className="min-h-40 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-floodlight"
              placeholder="Article body…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              minLength={20}
            />
            <Button type="submit" disabled={publishMutation.isPending}>
              Publish
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
