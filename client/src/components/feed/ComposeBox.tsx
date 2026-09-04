import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth";
import { useDemoFeedStore } from "@/stores/feed";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Hash,
  ImagePlus,
  Link2,
  Plus,
  Trophy,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

type ComposeMode = "text" | "poll" | "scoreboard";

export function ComposeBox({ onPosted }: { onPosted?: () => void }) {
  const user = useAuthStore((s) => s.user);
  const demoMode = useAuthStore((s) => s.demoMode);
  const demoCreate = useDemoFeedStore((s) => s.create);

  const [body, setBody] = useState("");
  const [mode, setMode] = useState<ComposeMode>("text");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [scoreboard, setScoreboard] = useState<{
    competition: string;
    homeSlug: string;
    awaySlug: string;
    homeScore: number;
    awayScore: number;
    status: "live" | "finished";
    minute: number;
  }>({
    competition: "Premier League",
    homeSlug: user?.teamSlug ?? "arsenal",
    awaySlug: "liverpool",
    homeScore: 0,
    awayScore: 0,
    status: "live",
    minute: 67,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = body.trim();
  const pollReady = mode !== "poll" || pollOptions.filter((o) => o.trim()).length >= 2;
  const canPost = trimmed.length > 0 && trimmed.length <= 280 && pollReady && !loading;

  async function submit() {
    if (!canPost || !user) return;
    setLoading(true);
    setError(null);

    const payload = {
      body: trimmed,
      kind: mode,
      pollOptions:
        mode === "poll"
          ? pollOptions.map((o) => o.trim()).filter(Boolean).slice(0, 4)
          : undefined,
      scoreboard: mode === "scoreboard" || showScoreboard ? scoreboard : undefined,
    };

    try {
      if (demoMode) {
        demoCreate({
          ...payload,
          kind: payload.scoreboard ? "scoreboard" : payload.kind,
          author: {
            id: user.id,
            handle: user.handle,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            role: user.role,
            teamSlug: user.teamSlug,
            teamShortName: user.teamSlug
              ? user.teamSlug.slice(0, 3).toUpperCase()
              : null,
            following: false,
          },
        });
      } else {
        await api.createPost({
          body: payload.body,
          kind: payload.scoreboard ? "scoreboard" : payload.kind,
          pollOptions: payload.pollOptions,
          scoreboard: payload.scoreboard,
        });
      }

      setBody("");
      setMode("text");
      setPollOptions(["", ""]);
      setShowScoreboard(false);
      onPosted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-black/[0.04] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-floodlight text-sm font-bold text-white">
          {(user?.displayName ?? "T").slice(0, 1)}
        </div>
        <textarea
          className="min-h-[52px] flex-1 resize-none border-0 bg-transparent pt-2 text-[15px] outline-none placeholder:text-muted"
          placeholder="Post to your terrace…"
          maxLength={280}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>

      {mode === "poll" && (
        <div className="mt-3 space-y-2 border-t border-line pt-3">
          {pollOptions.map((opt, i) => (
            <div key={i} className="flex gap-2">
              <input
                className="flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-floodlight"
                placeholder={`Option ${i + 1}`}
                value={opt}
                maxLength={80}
                onChange={(e) => {
                  const next = [...pollOptions];
                  next[i] = e.target.value;
                  setPollOptions(next);
                }}
              />
              {pollOptions.length > 2 && (
                <button
                  type="button"
                  className="rounded-lg p-2 text-muted hover:bg-rail"
                  onClick={() => setPollOptions(pollOptions.filter((_, j) => j !== i))}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          {pollOptions.length < 4 && (
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-medium text-floodlight"
              onClick={() => setPollOptions([...pollOptions, ""])}
            >
              <Plus className="h-3.5 w-3.5" /> Add option
            </button>
          )}
        </div>
      )}

      {(mode === "scoreboard" || showScoreboard) && (
        <div className="mt-3 grid gap-2 border-t border-line pt-3 sm:grid-cols-2">
          <label className="text-xs text-muted">
            Home slug
            <input
              className="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm"
              value={scoreboard.homeSlug}
              onChange={(e) => setScoreboard({ ...scoreboard, homeSlug: e.target.value })}
            />
          </label>
          <label className="text-xs text-muted">
            Away slug
            <input
              className="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm"
              value={scoreboard.awaySlug}
              onChange={(e) => setScoreboard({ ...scoreboard, awaySlug: e.target.value })}
            />
          </label>
          <label className="text-xs text-muted">
            Home
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm"
              value={scoreboard.homeScore}
              onChange={(e) =>
                setScoreboard({ ...scoreboard, homeScore: Number(e.target.value) })
              }
            />
          </label>
          <label className="text-xs text-muted">
            Away
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm"
              value={scoreboard.awayScore}
              onChange={(e) =>
                setScoreboard({ ...scoreboard, awayScore: Number(e.target.value) })
              }
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex items-center gap-0.5">
          <ToolBtn label="Image" disabled>
            <ImagePlus className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn
            label="Poll"
            active={mode === "poll"}
            onClick={() => {
              setMode(mode === "poll" ? "text" : "poll");
              setShowScoreboard(false);
            }}
          >
            <BarChart3 className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn
            label="Scoreboard"
            active={mode === "scoreboard" || showScoreboard}
            onClick={() => {
              if (mode === "scoreboard") {
                setMode("text");
                setShowScoreboard(false);
              } else {
                setMode("scoreboard");
                setShowScoreboard(true);
              }
            }}
          >
            <Trophy className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn label="Link" disabled>
            <Link2 className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn
            label="Hashtag"
            onClick={() => setBody((b) => (b.endsWith("#") ? b : `${b}${b ? " " : ""}#`))}
          >
            <Hash className="h-4 w-4" />
          </ToolBtn>
        </div>
        <div className="flex items-center gap-2">
          {error && <span className="text-xs text-attention">{error}</span>}
          <span className="hidden text-xs tabular-nums text-muted sm:inline">
            {body.length}/280
          </span>
          <Button
            disabled={!canPost}
            onClick={submit}
            className="rounded-full px-5 disabled:opacity-40"
          >
            {loading ? "…" : "Post"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ToolBtn({
  children,
  label,
  active,
  disabled,
  onClick,
}: {
  children: ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-lg p-2 text-muted transition hover:bg-rail hover:text-floodlight disabled:opacity-35",
        active && "bg-floodlight/10 text-floodlight",
      )}
    >
      {children}
    </button>
  );
}
