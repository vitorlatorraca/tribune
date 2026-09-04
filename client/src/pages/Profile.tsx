import { api } from "@/api/client";
import { Crest } from "@/components/Crest";
import { FeedLeftRail } from "@/components/feed/FeedLeftRail";
import { FeedRightRail } from "@/components/feed/FeedRightRail";
import { PostCard } from "@/components/feed/PostCard";
import { UserAvatar } from "@/components/UserAvatar";
import { networkForHandle } from "@/data/network";
import { PERSONAS } from "@/data/personas";
import { useAuthStore } from "@/stores/auth";
import { useDemoFeedStore } from "@/stores/feed";
import { cn } from "@/lib/utils";
import { PL_TEAMS_BY_SLUG } from "@tribune/shared";
import { useQuery } from "@tanstack/react-query";
import { Camera, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

type ProfileTab = "posts" | "info" | "network";

const KNOWN_PROFILES = Object.fromEntries(
  Object.values(PERSONAS).map((p) => [
    p.handle,
    {
      displayName: p.displayName,
      handle: p.handle,
      role: p.role,
      teamSlug: p.teamSlug,
      following: p.following,
      followers: p.followers,
      bio: p.bio,
      joinedLabel: p.joinedLabel,
      avatarUrl: p.avatarUrl,
      verified: p.verified,
    },
  ]),
);

function roleLabel(role: string) {
  if (role === "journalist") return "Journalist";
  if (role === "admin") return "Editor";
  return "Fan";
}

function formatCount(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k`;
  return String(n);
}

export function ProfilePage() {
  const { handle = "" } = useParams();
  const authUser = useAuthStore((s) => s.user);
  const demoMode = useAuthStore((s) => s.demoMode);
  const demoPosts = useDemoFeedStore((s) => s.posts);
  const [tab, setTab] = useState<ProfileTab>("posts");

  const { data: apiProfile } = useQuery({
    queryKey: ["profile", handle],
    queryFn: () => api.userProfile(handle),
    enabled: !demoMode && !!handle,
  });

  const { data: apiPosts } = useQuery({
    queryKey: ["profile-posts", handle],
    queryFn: () => api.userPosts(handle),
    enabled: !demoMode && !!handle,
  });

  const { data: apiNetwork } = useQuery({
    queryKey: ["profile-following", handle],
    queryFn: () => api.userFollowing(handle),
    enabled: !demoMode && !!handle && tab === "network",
  });

  const profile = useMemo(() => {
    if (!demoMode && apiProfile?.profile) {
      const p = apiProfile.profile;
      return {
        displayName: p.displayName,
        handle: p.handle,
        role: p.role,
        teamSlug: p.teamSlug ?? "arsenal",
        following: p.following,
        followers: p.followers,
        bio: p.bio ?? undefined,
        joinedLabel: `Joined ${new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(p.joinedAt))}`,
        avatarUrl: p.avatarUrl,
        verified: p.verified,
      };
    }
    const known = KNOWN_PROFILES[handle];
    if (known) return known;
    if (authUser && authUser.handle === handle) {
      return {
        displayName: authUser.displayName,
        handle: authUser.handle,
        role: (authUser.role ?? "fan") as "fan" | "journalist" | "admin",
        teamSlug: authUser.teamSlug ?? "arsenal",
        following: 1,
        followers: 0,
        bio: undefined as string | undefined,
        joinedLabel: "Joined Aug 2026",
        avatarUrl: authUser.avatarUrl,
        verified: false,
      };
    }
    return {
      displayName: handle.replace(/_/g, " "),
      handle,
      role: "fan" as const,
      teamSlug: "arsenal",
      following: 0,
      followers: 0,
      bio: undefined as string | undefined,
      joinedLabel: "Joined 2026",
      avatarUrl: null as string | null,
      verified: false,
    };
  }, [handle, authUser, demoMode, apiProfile]);

  const isOwn = authUser?.handle === profile.handle;
  const team = PL_TEAMS_BY_SLUG[profile.teamSlug as keyof typeof PL_TEAMS_BY_SLUG];
  const userPosts = useMemo(() => {
    if (!demoMode && apiPosts?.posts) return apiPosts.posts;
    return demoPosts.filter((p) => p.author.handle === profile.handle);
  }, [demoMode, apiPosts, demoPosts, profile.handle]);

  const network = useMemo(() => {
    if (!demoMode && apiNetwork?.following) {
      return apiNetwork.following.map((m) => ({
        handle: m.handle,
        followsYou: m.followsYou,
        displayName: m.displayName,
        avatarUrl: m.avatarUrl,
        verified: m.verified,
      }));
    }
    return networkForHandle(profile.handle).map((e) => {
      const p = PERSONAS[e.handle];
      return {
        handle: p.handle,
        followsYou: e.followsYou,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        verified: p.verified,
      };
    });
  }, [demoMode, apiNetwork, profile.handle]);

  const tabs: { id: ProfileTab; label: string }[] = [
    { id: "posts", label: "Posts" },
    { id: "info", label: "About" },
    { id: "network", label: "Network" },
  ];

  return (
    <div className="flex justify-center gap-4 xl:gap-5">
      <FeedLeftRail />

      <div className="min-w-0 w-full max-w-[600px] flex-1 space-y-3">
        <section className="overflow-hidden rounded-2xl border border-black/[0.04] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {/* Cover */}
          <div className="relative h-[140px] bg-gradient-to-br from-[#1a1f2c] via-[#2a3142] to-[#12151c] sm:h-[168px]">
            <div
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  "radial-gradient(ellipse 80% 60% at 20% 80%, rgba(239,1,7,0.35), transparent 55%), radial-gradient(ellipse 60% 50% at 90% 20%, rgba(27,58,107,0.45), transparent 50%)",
              }}
            />
            {isOwn && (
              <button
                type="button"
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-black/45 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm hover:bg-black/55"
              >
                <Camera className="h-3.5 w-3.5" />
                Add cover
              </button>
            )}
          </div>

          <div className="relative px-4 pb-4 sm:px-5">
            <div className="flex items-end justify-between gap-3">
              <div className="-mt-10 shrink-0 sm:-mt-12">
                <UserAvatar
                  name={profile.displayName}
                  avatarUrl={profile.avatarUrl}
                  size={96}
                  className="border-4 border-white shadow-sm"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2 pb-1 pt-3">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-[#f3f4f6]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View public
                </button>
                {isOwn ? (
                  <Link
                    to="/settings"
                    className="rounded-full bg-floodlight px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Edit profile
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="rounded-full bg-floodlight px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Follow
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3">
              <h1 className="text-xl font-bold leading-tight text-ink sm:text-2xl">
                {profile.displayName}
                {profile.verified && (
                  <span className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-floodlight text-[9px] text-white">
                    ✓
                  </span>
                )}
              </h1>
              <p className="mt-0.5 text-sm text-muted">@{profile.handle}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#e8eef8] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-floodlight">
                  {roleLabel(profile.role)}
                </span>
                {team && (
                  <Link
                    to="/my-club"
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-semibold text-ink hover:bg-[#e8eaed]"
                  >
                    <Crest slug={team.slug} size={14} />
                    {team.name}
                  </Link>
                )}
              </div>

              {profile.bio && (
                <p className="mt-3 text-sm leading-relaxed text-ink/90">{profile.bio}</p>
              )}

              <div className="mt-3 flex flex-wrap gap-4 text-sm">
                <button type="button" className="hover:underline">
                  <span className="font-bold tabular-nums">{formatCount(profile.following)}</span>{" "}
                  <span className="text-muted">Following</span>
                </button>
                <button type="button" className="hover:underline">
                  <span className="font-bold tabular-nums">{formatCount(profile.followers)}</span>{" "}
                  <span className="text-muted">Followers</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex border-t border-black/[0.06]">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "relative flex-1 px-3 py-3 text-sm font-semibold text-muted transition hover:text-ink",
                  tab === t.id && "text-ink",
                )}
              >
                {t.label}
                {tab === t.id && (
                  <span className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-attention" />
                )}
              </button>
            ))}
          </div>
        </section>

        {tab === "posts" && (
          <div className="space-y-3">
            {userPosts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-black/10 bg-white px-5 py-12 text-center">
                <p className="font-semibold">No posts yet</p>
                <p className="mt-1 text-sm text-muted">
                  {isOwn ? "Share something with the terrace." : "This fan hasn’t posted yet."}
                </p>
              </div>
            ) : (
              userPosts.map((p) => <PostCard key={p.id} post={p} />)
            )}
          </div>
        )}

        {tab === "info" && (
          <section className="rounded-2xl border border-black/[0.04] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">About</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-black/[0.04] pb-3">
                <dt className="text-muted">Club</dt>
                <dd className="inline-flex items-center gap-2 font-semibold">
                  {team && <Crest slug={team.slug} size={18} />}
                  {team?.name ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-black/[0.04] pb-3">
                <dt className="text-muted">Role</dt>
                <dd className="font-semibold">{roleLabel(profile.role)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-black/[0.04] pb-3">
                <dt className="text-muted">Handle</dt>
                <dd className="font-semibold">@{profile.handle}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">On Tribune</dt>
                <dd className="font-semibold">{profile.joinedLabel}</dd>
              </div>
            </dl>
          </section>
        )}

        {tab === "network" && (
          <section className="rounded-2xl border border-black/[0.04] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Network</h2>
            <p className="mt-3 text-sm text-muted">
              Following {formatCount(profile.following)} · Followers{" "}
              {formatCount(profile.followers)}
            </p>
            <ul className="mt-4 divide-y divide-black/[0.04]">
              {network.map((u) => (
                  <li key={u.handle} className="flex items-center gap-3 py-3">
                    <Link to={`/profile/${u.handle}`}>
                      <UserAvatar name={u.displayName} avatarUrl={u.avatarUrl} size={40} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/profile/${u.handle}`}
                        className="flex items-center gap-1 truncate text-sm font-semibold hover:underline"
                      >
                        {u.displayName}
                        {u.verified && (
                          <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-floodlight text-[8px] text-white">
                            ✓
                          </span>
                        )}
                      </Link>
                      <p className="text-xs text-muted">
                        @{u.handle}
                        {u.followsYou && (
                          <span className="ml-1.5 text-[11px] text-muted/80">· Follows you</span>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="rounded-full border border-black/[0.08] px-3 py-1.5 text-xs font-semibold hover:bg-[#f3f4f6]"
                    >
                      Following
                    </button>
                  </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <FeedRightRail />
    </div>
  );
}
