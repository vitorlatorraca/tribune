import type {
  JournalistApplicationDto,
  MatchRatingsDto,
  NewsArticleDto,
  TerraceReplyDto,
  TerraceTopicDto,
  TransferDto,
} from "@tribune/shared";
import { seedClubNews, seedClubReplies, seedClubTopics } from "@/data/demo-club-content";
import { seedTransfers } from "@/data/demo-transfers";
import { playerPhotoUrl } from "@/lib/players";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/** MD2 vs Liverpool — averages after a 2–1 Emirates win. Opta photo codes. */
const arsenalSquad = [
  { playerId: "p1", name: "David Raya", shortName: "Raya", position: "GK", shirtNumber: 22, average: 7.2, yourScore: 7.0 as number | null, voteCount: 418, apiFootballId: 154561 },
  { playerId: "p2", name: "Ben White", shortName: "White", position: "RB", shirtNumber: 4, average: 6.8, yourScore: 6.5, voteCount: 392, apiFootballId: 198869 },
  { playerId: "p3", name: "William Saliba", shortName: "Saliba", position: "CB", shirtNumber: 2, average: 7.6, yourScore: 7.5, voteCount: 451, apiFootballId: 462424 },
  { playerId: "p4", name: "Gabriel Magalhães", shortName: "Gabriel", position: "CB", shirtNumber: 6, average: 7.5, yourScore: 7.5, voteCount: 440, apiFootballId: 226597 },
  { playerId: "p5", name: "Jurriën Timber", shortName: "Timber", position: "LB", shirtNumber: 12, average: 7.1, yourScore: 7.0, voteCount: 376, apiFootballId: 445122 },
  { playerId: "p6", name: "Declan Rice", shortName: "Rice", position: "DM", shirtNumber: 41, average: 8.1, yourScore: 8.0, voteCount: 502, apiFootballId: 204480 },
  { playerId: "p7", name: "Martin Ødegaard", shortName: "Ødegaard", position: "AM", shirtNumber: 8, average: 7.8, yourScore: 8.0, voteCount: 488, apiFootballId: 184029 },
  { playerId: "p8", name: "Eberechi Eze", shortName: "Eze", position: "AM", shirtNumber: 10, average: 7.4, yourScore: 7.5, voteCount: 534, apiFootballId: 232413 },
  { playerId: "p9", name: "Bukayo Saka", shortName: "Saka", position: "RW", shirtNumber: 7, average: 8.4, yourScore: 8.5, voteCount: 610, apiFootballId: 223340 },
  { playerId: "p10", name: "Kai Havertz", shortName: "Havertz", position: "ST", shirtNumber: 29, average: 7.3, yourScore: 7.0, voteCount: 401, apiFootballId: 219847 },
  { playerId: "p11", name: "Noni Madueke", shortName: "Madueke", position: "LW", shirtNumber: 20, average: 7.0, yourScore: null as number | null, voteCount: 356, apiFootballId: 248857 },
].map((p) => ({ ...p, photoUrl: playerPhotoUrl(p.apiFootballId) }));

function buildMatchRatings(
  players: MatchRatingsDto["players"] = arsenalSquad.map((p) => ({ ...p })),
): MatchRatingsDto {
  const rated = players.filter((p) => p.average != null);
  const yours = players.filter((p) => p.yourScore != null);
  const potm = [...rated].sort((a, b) => (b.average ?? 0) - (a.average ?? 0))[0];
  return {
    fixtureId: "fx-md2-1",
    kickoffAt: "2026-08-30T16:30:00+01:00",
    competition: "Premier League",
    opponentName: "Liverpool",
    opponentSlug: "liverpool",
    homeScore: 2,
    awayScore: 1,
    isHome: true,
    yourAverage:
      yours.length > 0
        ? Math.round((yours.reduce((s, p) => s + (p.yourScore ?? 0), 0) / yours.length) * 100) / 100
        : null,
    crowdAverage:
      rated.length > 0
        ? Math.round((rated.reduce((s, p) => s + (p.average ?? 0), 0) / rated.length) * 100) / 100
        : null,
    playerOfTheMatch: potm
      ? { playerId: potm.playerId, name: potm.name, average: potm.average! }
      : null,
    players,
  };
}

/**
 * Transfer window — see `@/data/demo-transfers` (full summer board + post-deadline).
 * Club feed/news/terrace — see `@/data/demo-club-content`.
 */

interface CommunityState {
  ratings: MatchRatingsDto;
  transfers: TransferDto[];
  topics: TerraceTopicDto[];
  replies: Record<string, TerraceReplyDto[]>;
  news: NewsArticleDto[];
  journalistApp: JournalistApplicationDto | null;
  ratePlayer: (playerId: string, score: number) => void;
  voteTransfer: (id: string, vote: "sell" | "buy") => void;
  createTopic: (
    title: string,
    body: string,
    author: TerraceTopicDto["author"],
    teamSlug?: string,
  ) => void;
  replyTopic: (topicId: string, body: string, author: TerraceReplyDto["author"]) => void;
  applyJournalist: (pitch: string, teamSlug: string, teamName: string) => void;
  publishNews: (input: {
    title: string;
    excerpt: string;
    body: string;
    author: NewsArticleDto["author"];
    team: NewsArticleDto["team"];
  }) => void;
}

export const useCommunityStore = create<CommunityState>()(
  persist(
    (set, get) => ({
      ratings: buildMatchRatings(),
      transfers: seedTransfers(),
      topics: seedClubTopics(),
      replies: seedClubReplies(),
      news: seedClubNews(),
      journalistApp: null,
      ratePlayer: (playerId, score) => {
        const players = get().ratings.players.map((p) =>
          p.playerId === playerId
            ? {
                ...p,
                yourScore: score,
                average:
                  p.yourScore == null
                    ? Math.round((((p.average ?? score) * p.voteCount + score) / (p.voteCount + 1)) * 100) /
                      100
                    : p.average,
                voteCount: p.yourScore == null ? p.voteCount + 1 : p.voteCount,
              }
            : p,
        );
        set({ ratings: buildMatchRatings(players) });
      },
      voteTransfer: (id, vote) => {
        set({
          transfers: get().transfers.map((t) => {
            if (t.id !== id) return t;
            let sell = t.sellVotes;
            let buy = t.buyVotes;
            if (t.myVote === "sell") sell = Math.max(0, sell - 1);
            if (t.myVote === "buy") buy = Math.max(0, buy - 1);
            if (vote === "sell") sell += 1;
            else buy += 1;
            return { ...t, sellVotes: sell, buyVotes: buy, myVote: vote };
          }),
        });
      },
      createTopic: (title, body, author, teamSlug = "arsenal") => {
        const topic: TerraceTopicDto = {
          id: `tp-${crypto.randomUUID()}`,
          title,
          body,
          replyCount: 0,
          createdAt: new Date().toISOString(),
          author,
          teamSlug,
        };
        set({ topics: [topic, ...get().topics] });
      },
      replyTopic: (topicId, body, author) => {
        const reply: TerraceReplyDto = {
          id: `rp-${crypto.randomUUID()}`,
          body,
          createdAt: new Date().toISOString(),
          author,
        };
        const replies = { ...get().replies };
        replies[topicId] = [...(replies[topicId] ?? []), reply];
        set({
          replies,
          topics: get().topics.map((t) =>
            t.id === topicId ? { ...t, replyCount: t.replyCount + 1 } : t,
          ),
        });
      },
      applyJournalist: (pitch, teamSlug, teamName) => {
        set({
          journalistApp: {
            id: `app-${crypto.randomUUID()}`,
            pitch,
            portfolioUrl: null,
            status: "pending",
            createdAt: new Date().toISOString(),
            teamSlug,
            teamName,
          },
        });
      },
      publishNews: (input) => {
        const article: NewsArticleDto = {
          id: `n-${crypto.randomUUID()}`,
          title: input.title,
          slug: `${input.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .slice(0, 40)}-${Date.now().toString(36)}`,
          excerpt: input.excerpt,
          body: input.body,
          coverUrl: null,
          publishedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          team: input.team,
          author: input.author,
        };
        set({ news: [article, ...get().news] });
      },
    }),
    {
      name: "tribune-community",
      version: 11,
      migrate: () => ({
        ratings: buildMatchRatings(),
        transfers: seedTransfers(),
        topics: seedClubTopics(),
        replies: seedClubReplies(),
        news: seedClubNews(),
        journalistApp: null,
      }),
    },
  ),
);
