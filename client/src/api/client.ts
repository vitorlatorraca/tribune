import type {
  FeedPost,
  FeedTab,
  FixtureDetailDto,
  FixtureDto,
  FixtureFilter,
  JournalistApplicationDto,
  MatchRatingsDto,
  NewsArticleDto,
  PostMetadata,
  SessionUser,
  StandingRowDto,
  TerraceReplyDto,
  TerraceTopicDto,
  TransferDto,
  UserNetworkMemberDto,
  UserProfileDto,
} from "@tribune/shared";

/** Error from the API (or from reaching it), with the HTTP status when there is one. */
export class ApiError extends Error {
  status: number | null;
  fields: Record<string, string[]> | null;
  constructor(message: string, status: number | null = null, fields: Record<string, string[]> | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
  /** True when the server never answered (offline, timeout, 502/503/504). */
  get unreachable() {
    return this.status === null || this.status >= 502;
  }
}

function friendlyMessage(status: number, serverMessage: string | null): string {
  if (serverMessage) return serverMessage;
  if (status === 429) return "Too many attempts. Wait a few minutes and try again.";
  if (status >= 500) return "The server hit a problem. Try again in a moment.";
  if (status === 404) return "We could not find that.";
  return `Request failed (${status}).`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  // Serverless cold starts + bcrypt can take several seconds; a 4s cap made
  // signup/login look broken even when the account was created.
  const timeoutMs = init?.method && init.method !== "GET" ? 20_000 : 12_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(path, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      ...init,
      signal: init?.signal ?? controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: unknown;
      fields?: Record<string, string[]>;
    };
    if (!res.ok) {
      const serverMessage = typeof data.error === "string" ? data.error : null;
      throw new ApiError(friendlyMessage(res.status, serverMessage), res.status, data.fields ?? null);
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("The server took too long to answer. Check your connection and try again.");
    }
    if (err instanceof TypeError) {
      throw new ApiError("We could not reach the server. Check your connection and try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  health: () => request<{ ok: boolean }>("/api/health"),
  me: () => request<{ user: SessionUser }>("/api/auth/me"),
  signup: (body: {
    email: string;
    password: string;
    handle: string;
    displayName: string;
  }) => request<{ user: SessionUser }>("/api/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<{ user: SessionUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  selectClub: (teamSlug: string) =>
    request<{ user: SessionUser }>("/api/auth/select-club", {
      method: "POST",
      body: JSON.stringify({ teamSlug }),
    }),
  resetPassword: (token: string, password: string) =>
    request<{ ok: boolean }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    }),
  forgotPassword: (email: string) =>
    request<{ ok: boolean }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  teams: () =>
    request<{
      season: number;
      teams: Array<{
        id: string;
        slug: string;
        name: string;
        shortName: string;
        apiFootballId: number;
        stadium: string | null;
        city: string | null;
        primaryColor: string | null;
        crestPath: string | null;
      }>;
    }>("/api/teams"),

  feed: (tab: FeedTab, cursor?: string) => {
    const params = new URLSearchParams({ tab });
    if (cursor) params.set("cursor", cursor);
    return request<{ posts: FeedPost[]; nextCursor: string | null }>(
      `/api/feed?${params}`,
    );
  },
  bookmarks: () => request<{ posts: FeedPost[] }>("/api/feed/bookmarks"),
  createPost: (body: {
    body: string;
    kind?: "text" | "poll" | "scoreboard";
    pollOptions?: string[];
    scoreboard?: PostMetadata["scoreboard"];
    imageUrl?: string;
  }) =>
    request<{ post: FeedPost }>("/api/feed", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  toggleLike: (postId: string) =>
    request<{ liked: boolean }>(`/api/feed/${postId}/like`, { method: "POST" }),
  toggleBookmark: (postId: string) =>
    request<{ bookmarked: boolean }>(`/api/feed/${postId}/bookmark`, {
      method: "POST",
    }),
  votePoll: (postId: string, optionIndex: number) =>
    request<{ optionIndex: number; pollCounts: number[] }>(
      `/api/feed/${postId}/poll-vote`,
      { method: "POST", body: JSON.stringify({ optionIndex }) },
    ),
  toggleFollow: (handle: string) =>
    request<{ following: boolean }>(`/api/users/${handle}/follow`, {
      method: "POST",
    }),

  userProfile: (handle: string) =>
    request<{ profile: UserProfileDto }>(`/api/users/${encodeURIComponent(handle)}`),

  userPosts: (handle: string) =>
    request<{ posts: FeedPost[] }>(`/api/users/${encodeURIComponent(handle)}/posts`),

  userFollowing: (handle: string) =>
    request<{ following: UserNetworkMemberDto[] }>(
      `/api/users/${encodeURIComponent(handle)}/following`,
    ),

  standings: () =>
    request<{ season: number; standings: StandingRowDto[] }>("/api/teams/standings"),

  fixtures: (params?: {
    filter?: FixtureFilter;
    teamSlug?: string;
    competition?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.filter) q.set("filter", params.filter);
    if (params?.teamSlug) q.set("teamSlug", params.teamSlug);
    if (params?.competition) q.set("competition", params.competition);
    const qs = q.toString();
    return request<{
      season: number;
      filter: FixtureFilter;
      competitions: string[];
      fixtures: FixtureDto[];
    }>(`/api/fixtures${qs ? `?${qs}` : ""}`);
  },

  fixture: (matchId: string) =>
    request<{ fixture: FixtureDetailDto }>(`/api/fixtures/${matchId}`),

  syncStatus: () =>
    request<{ apiFootballConfigured: boolean; season: number }>("/api/cron/status"),

  ratingMatches: (teamSlug: string) =>
    request<{
      matches: Array<{
        fixtureId: string;
        kickoffAt: string;
        competition: string;
        opponentName: string;
        opponentSlug: string;
        homeScore: number | null;
        awayScore: number | null;
        isHome: boolean;
      }>;
    }>(`/api/ratings/matches?teamSlug=${encodeURIComponent(teamSlug)}`),

  matchRatings: (fixtureId: string) =>
    request<MatchRatingsDto>(`/api/ratings/${fixtureId}`),

  ratePlayer: (fixtureId: string, playerId: string, score: number) =>
    request<{ ok: boolean; score: number }>(`/api/ratings/${fixtureId}`, {
      method: "POST",
      body: JSON.stringify({ playerId, score }),
    }),

  transfers: (
    teamSlug?: string,
    filters?: {
      status?: string;
      direction?: "in" | "out";
      q?: string;
      limit?: number;
    },
  ) => {
    const params = new URLSearchParams();
    if (teamSlug) params.set("teamSlug", teamSlug);
    if (filters?.status) params.set("status", filters.status);
    if (filters?.direction) params.set("direction", filters.direction);
    if (filters?.q) params.set("q", filters.q);
    params.set("limit", String(filters?.limit ?? 600));
    return request<{ transfers: TransferDto[]; total: number }>(
      `/api/transfers?${params.toString()}`,
    );
  },

  voteTransfer: (id: string, vote: "sell" | "buy") =>
    request<{ sellVotes: number; buyVotes: number; myVote: "sell" | "buy" }>(
      `/api/transfers/${id}/vote`,
      { method: "POST", body: JSON.stringify({ vote }) },
    ),

  terraceTopics: (teamSlug: string) =>
    request<{ topics: TerraceTopicDto[] }>(
      `/api/terrace/topics?teamSlug=${encodeURIComponent(teamSlug)}`,
    ),

  terraceTopic: (id: string) =>
    request<{ topic: TerraceTopicDto; replies: TerraceReplyDto[] }>(
      `/api/terrace/topics/${id}`,
    ),

  createTerraceTopic: (body: { title: string; body: string; teamSlug?: string }) =>
    request<{ topic: TerraceTopicDto }>("/api/terrace/topics", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  replyTerrace: (topicId: string, body: string) =>
    request<{ reply: TerraceReplyDto }>(`/api/terrace/topics/${topicId}/replies`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),

  news: (teamSlug?: string) => {
    const q = teamSlug ? `?teamSlug=${encodeURIComponent(teamSlug)}` : "";
    return request<{ articles: NewsArticleDto[] }>(`/api/news${q}`);
  },

  newsArticle: (slug: string) =>
    request<{ article: NewsArticleDto }>(`/api/news/${encodeURIComponent(slug)}`),

  applyJournalist: (body: { pitch: string; portfolioUrl?: string; teamSlug?: string }) =>
    request<{ application: JournalistApplicationDto }>("/api/news/apply", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  journalistDesk: () =>
    request<{
      role: SessionUser["role"];
      application: JournalistApplicationDto | null;
    }>("/api/news/desk/mine"),

  publishNews: (body: {
    title: string;
    excerpt?: string;
    body: string;
    coverUrl?: string;
    teamSlug?: string;
  }) =>
    request<{ article: NewsArticleDto }>("/api/news", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  approveJournalist: (id: string) =>
    request<{ ok: boolean }>(`/api/news/desk/applications/${id}/approve`, {
      method: "POST",
    }),
};
