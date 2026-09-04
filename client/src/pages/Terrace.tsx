import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/stores/auth";
import { useCommunityStore } from "@/stores/community";
import { formatKickoff } from "@/lib/utils";
import type { TerraceTopicDto } from "@tribune/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { Link, useParams } from "react-router-dom";

export function MyClubTerracePage() {
  const demoMode = useAuthStore((s) => s.demoMode);
  const user = useAuthStore((s) => s.user);
  const clubSlug = user?.teamSlug ?? null;
  const teamSlug = clubSlug ?? "arsenal";
  const topics = useCommunityStore((s) => s.topics);
  const createTopic = useCommunityStore((s) => s.createTopic);
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [open, setOpen] = useState(false);

  const query = useQuery({
    queryKey: ["terrace", teamSlug],
    queryFn: () => api.terraceTopics(teamSlug),
    enabled: !demoMode,
    retry: false,
  });

  const list: TerraceTopicDto[] = demoMode
    ? clubSlug
      ? topics.filter((t) => t.teamSlug === clubSlug)
      : topics
    : (query.data?.topics ?? []);

  const createMutation = useMutation({
    mutationFn: () => api.createTerraceTopic({ title, body, teamSlug }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["terrace", teamSlug] });
      setTitle("");
      setBody("");
      setOpen(false);
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim() || !user) return;
    if (demoMode) {
      createTopic(title.trim(), body.trim(), {
        id: user.id,
        handle: user.handle,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
      }, teamSlug);
      setTitle("");
      setBody("");
      setOpen(false);
      return;
    }
    createMutation.mutate();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Club forum — topics and replies for your stand.</p>
        </div>
        <Button onClick={() => setOpen((v) => !v)}>
          {open ? "Cancel" : "New topic"}
        </Button>
      </div>

      {open && (
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <Input
            placeholder="Topic title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={160}
          />
          <textarea
            className="min-h-24 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-floodlight"
            placeholder="What's the debate?"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            maxLength={4000}
          />
          <Button type="submit" disabled={createMutation.isPending}>
            Post to terrace
          </Button>
        </form>
      )}

      {!demoMode && query.isLoading && (
        <p className="text-sm text-muted">Loading terrace…</p>
      )}

      <div className="space-y-3">
        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white/70 px-5 py-10 text-center">
            <p className="font-semibold">Quiet terrace</p>
            <p className="mt-1 text-sm text-muted">Start the first debate for your club.</p>
          </div>
        ) : (
          list.map((t) => (
            <Link
              key={t.id}
              to={`/my-club/terrace/${t.id}`}
              className="block rounded-2xl border border-line bg-white p-4 transition hover:border-floodlight/40"
            >
              <h3 className="font-semibold">{t.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{t.body}</p>
              <p className="mt-2 text-xs text-muted">
                @{t.author.handle} · {t.replyCount} replies · {formatKickoff(t.createdAt)}
              </p>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

export function TerraceTopicPage() {
  const { topicId } = useParams<{ topicId: string }>();
  const demoMode = useAuthStore((s) => s.demoMode);
  const user = useAuthStore((s) => s.user);
  const topics = useCommunityStore((s) => s.topics);
  const repliesMap = useCommunityStore((s) => s.replies);
  const replyTopic = useCommunityStore((s) => s.replyTopic);
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");

  const query = useQuery({
    queryKey: ["terrace-topic", topicId],
    queryFn: () => api.terraceTopic(topicId!),
    enabled: !demoMode && Boolean(topicId),
    retry: false,
  });

  const topic = demoMode
    ? topics.find((t) => t.id === topicId)
    : query.data?.topic;
  const replies = demoMode
    ? (repliesMap[topicId!] ?? [])
    : (query.data?.replies ?? []);

  const replyMutation = useMutation({
    mutationFn: () => api.replyTerrace(topicId!, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["terrace-topic", topicId] });
      setBody("");
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim() || !user || !topicId) return;
    if (demoMode) {
      replyTopic(topicId, body.trim(), {
        id: user.id,
        handle: user.handle,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
      });
      setBody("");
      return;
    }
    replyMutation.mutate();
  }

  if (!topic) {
    return (
      <div className="py-10 text-center">
        <p className="font-semibold">Topic not found</p>
        <Link to="/my-club/terrace" className="mt-2 inline-block text-floodlight underline">
          Back to terrace
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/my-club/terrace" className="text-sm text-floodlight hover:underline">
        ← Terrace
      </Link>
      <article className="rounded-2xl border border-line bg-white p-5">
        <h1 className="text-xl font-semibold">{topic.title}</h1>
        <p className="mt-1 text-xs text-muted">
          @{topic.author.handle} · {formatKickoff(topic.createdAt)}
        </p>
        <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed">{topic.body}</p>
      </article>

      <div className="space-y-3">
        {replies.map((r) => (
          <div key={r.id} className="rounded-xl border border-line bg-white px-4 py-3">
            <p className="text-xs text-muted">
              @{r.author.handle} · {formatKickoff(r.createdAt)}
            </p>
            <p className="mt-1 text-sm leading-relaxed">{r.body}</p>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-4">
        <textarea
          className="min-h-20 w-full resize-none border-0 text-sm outline-none placeholder:text-muted"
          placeholder="Reply on the terrace…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={2000}
          required
        />
        <div className="mt-2 flex justify-end">
          <Button type="submit" disabled={replyMutation.isPending}>
            Reply
          </Button>
        </div>
      </form>
    </div>
  );
}
