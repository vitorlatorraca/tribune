import { PL_TEAMS, PERSONAS } from "@tribune/shared";

/** Lightweight club social seed for Postgres — mirrors client demo-club-content themes. */
export function buildClubSocialSeed(userIds: Record<string, string>, bySlug: Record<string, { id: string; slug: string; name: string }>) {
  const now = Date.now();
  const deskId = userIds.terrace_desk;
  const adminId = userIds.tribune_admin;

  const posts: Array<{
    authorId: string;
    kind: "text" | "poll" | "scoreboard" | "quote";
    body: string;
    likeCount: number;
    createdAt: Date;
    pollOptions?: string[];
    metadata?: Record<string, unknown>;
  }> = [];

  if (adminId) {
    posts.push({
      authorId: adminId,
      kind: "text",
      body: "Tribune desk is live for 2026–27. Journalists apply in-app; fans keep it on the terrace. Play fair.",
      likeCount: 210,
      createdAt: new Date(now - 10 * 60_000),
    });
  }
  if (deskId) {
    posts.push({
      authorId: deskId,
      kind: "text",
      body: "Summer window closed 1 Sep. Biggest movers: Enzo → City, Rogers → Chelsea, Anderson → City, Tonali → Spurs, Guimarães → Arsenal.",
      likeCount: 480,
      createdAt: new Date(now - 25 * 60_000),
    });
  }

  for (const persona of Object.values(PERSONAS)) {
    if (persona.role !== "fan" || !persona.teamSlug) continue;
    const authorId = userIds[persona.handle];
    if (!authorId) continue;
    const club = PL_TEAMS.find((t) => t.slug === persona.teamSlug);
    posts.push({
      authorId,
      kind: "text",
      body: `${club?.shortName ?? persona.teamSlug}: early season form is one thing — the summer spend has to show on the pitch now.`,
      likeCount: 40 + posts.length * 3,
      createdAt: new Date(now - (30 + posts.length) * 60_000),
    });
    posts.push({
      authorId,
      kind: "text",
      body: `Matchday chat open for ${club?.name ?? persona.teamSlug}. What’s the XI this weekend?`,
      likeCount: 20 + posts.length * 2,
      createdAt: new Date(now - (45 + posts.length) * 60_000),
    });
  }

  const news: Array<{
    authorId: string;
    teamId: string;
    title: string;
    slug: string;
    excerpt: string;
    body: string;
    publishedAt: Date;
  }> = [];

  const topics: Array<{
    teamId: string;
    authorId: string;
    title: string;
    body: string;
    replyCount: number;
  }> = [];

  for (const club of PL_TEAMS) {
    const team = bySlug[club.slug];
    if (!team) continue;
    const fan = Object.values(PERSONAS).find((p) => p.teamSlug === club.slug);
    const fanId = fan ? userIds[fan.handle] : undefined;
    const authorId = deskId ?? fanId;
    if (!authorId) continue;

    news.push({
      authorId,
      teamId: team.id,
      title: `${club.name}: summer window 2026 wrapped`,
      slug: `${club.slug}-summer-window-2026`,
      excerpt: `Tribune desk notes on ${club.shortName} after the European window closed.`,
      body: `${club.name} reshaped the squad across the summer 2026 window.\n\nFans will judge the deals on points — not press releases — as the 2026–27 title race unfolds.`,
      publishedAt: new Date(now - news.length * 3 * 3_600_000),
    });

    if (fanId) {
      topics.push({
        teamId: team.id,
        authorId: fanId,
        title: `${club.shortName} terrace — biggest talking point?`,
        body: `Open thread for ${club.name} supporters. Keep it about the football.`,
        replyCount: 0,
      });
      topics.push({
        teamId: team.id,
        authorId: fanId,
        title: `First XI after the window — who starts?`,
        body: `Name your preferred lineup after the summer arrivals and exits.`,
        replyCount: 0,
      });
    }
  }

  return { posts, news, topics, deskId };
}
