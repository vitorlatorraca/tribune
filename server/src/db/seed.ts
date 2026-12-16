import "../lib/env.js";
import { PL_TEAMS, CURRENT_SEASON, PERSONAS, PROFILE_FOLLOWING, plPlayerPhotoUrl } from "@tribune/shared";
import { eq, inArray } from "drizzle-orm";
import { db, pool } from "./index.js";
import { posts, standings, teams, transfers, users, fixtures, players, newsArticles, terraceTopics, terraceReplies, follows, likes, bookmarks, pollVotes } from "./schema.js";
import { hashPassword } from "../lib/password.js";
import { fallbackFixtures } from "./fallback-fixtures.js";
import { syncIfConfigured } from "../sync/football-sync.js";
import { ARSENAL_SQUAD } from "./arsenal-squad.js";
import { TRANSFER_SEED_2026 } from "./transfer-seed-2026.js";
import { buildClubSocialSeed } from "./club-social-seed.js";
import crypto from "node:crypto";

/**
 * The seed creates demo accounts (including an admin). It must never run
 * against a shared or production database with a known password.
 */
function isLocalDatabase(url: string | undefined) {
  if (!url) return true; // falls back to the local docker Postgres
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "postgres";
  } catch {
    return false;
  }
}

function assertSafeToSeed() {
  const isProdEnv =
    process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
  const local = isLocalDatabase(process.env.DATABASE_URL);
  if ((isProdEnv || !local) && process.env.ALLOW_REMOTE_SEED !== "true") {
    throw new Error(
      "Refusing to seed: DATABASE_URL is not a local database (or NODE_ENV is production). " +
        "Set ALLOW_REMOTE_SEED=true only if you really mean to seed a shared database.",
    );
  }
  return local;
}

function demoPassword(local: boolean) {
  if (process.env.DEMO_SEED_PASSWORD) return process.env.DEMO_SEED_PASSWORD;
  if (local) return "password123";
  const generated = crypto.randomBytes(18).toString("base64url");
  console.log(`Demo accounts password for this database (store it safely): ${generated}`);
  return generated;
}

async function main() {
  const localDb = assertSafeToSeed();
  console.log(`Seeding ${PL_TEAMS.length} Premier League clubs (${CURRENT_SEASON})…`);

  for (const club of PL_TEAMS) {
    const existing = await db.query.teams.findFirst({
      where: eq(teams.slug, club.slug),
    });
    if (existing) {
      await db
        .update(teams)
        .set({
          name: club.name,
          shortName: club.shortName,
          apiFootballId: club.apiFootballId,
          stadium: club.stadium,
          city: club.city,
          primaryColor: club.primaryColor,
          secondaryColor: club.secondaryColor,
          crestPath: `/assets/crests/${club.slug}.png`,
        })
        .where(eq(teams.id, existing.id));
    } else {
      await db.insert(teams).values({
        slug: club.slug,
        name: club.name,
        shortName: club.shortName,
        apiFootballId: club.apiFootballId,
        stadium: club.stadium,
        city: club.city,
        primaryColor: club.primaryColor,
        secondaryColor: club.secondaryColor,
        crestPath: `/assets/crests/${club.slug}.png`,
      });
    }
  }

  const allTeams = await db.select().from(teams);
  const bySlug = Object.fromEntries(allTeams.map((t) => [t.slug, t]));

  // 2026–27 snapshot after MD2 (in-world ~1 Sep 2026)
  const demoTable: Array<{
    slug: string;
    rank: number;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    gf: number;
    ga: number;
    pts: number;
    form: Array<"W" | "D" | "L">;
  }> = [
    { slug: "arsenal", rank: 1, played: 2, won: 2, drawn: 0, lost: 0, gf: 5, ga: 1, pts: 6, form: ["W", "W"] },
    { slug: "brighton", rank: 2, played: 2, won: 2, drawn: 0, lost: 0, gf: 6, ga: 2, pts: 6, form: ["W", "W"] },
    { slug: "manchester-city", rank: 3, played: 2, won: 2, drawn: 0, lost: 0, gf: 5, ga: 2, pts: 6, form: ["W", "W"] },
    { slug: "brentford", rank: 4, played: 2, won: 2, drawn: 0, lost: 0, gf: 4, ga: 1, pts: 6, form: ["W", "W"] },
    { slug: "everton", rank: 5, played: 2, won: 1, drawn: 1, lost: 0, gf: 3, ga: 1, pts: 4, form: ["W", "D"] },
    { slug: "chelsea", rank: 6, played: 2, won: 1, drawn: 1, lost: 0, gf: 4, ga: 3, pts: 4, form: ["W", "D"] },
    { slug: "fulham", rank: 7, played: 2, won: 1, drawn: 1, lost: 0, gf: 3, ga: 2, pts: 4, form: ["W", "D"] },
    { slug: "hull-city", rank: 8, played: 2, won: 1, drawn: 0, lost: 1, gf: 4, ga: 3, pts: 3, form: ["L", "W"] },
    { slug: "ipswich-town", rank: 9, played: 2, won: 1, drawn: 0, lost: 1, gf: 3, ga: 3, pts: 3, form: ["L", "W"] },
    { slug: "newcastle-united", rank: 10, played: 2, won: 0, drawn: 2, lost: 0, gf: 3, ga: 3, pts: 2, form: ["D", "D"] },
    { slug: "leeds-united", rank: 11, played: 2, won: 0, drawn: 2, lost: 0, gf: 2, ga: 2, pts: 2, form: ["D", "D"] },
    { slug: "liverpool", rank: 12, played: 2, won: 0, drawn: 1, lost: 1, gf: 2, ga: 3, pts: 1, form: ["D", "L"] },
    { slug: "bournemouth", rank: 13, played: 2, won: 0, drawn: 1, lost: 1, gf: 1, ga: 2, pts: 1, form: ["L", "D"] },
    { slug: "sunderland", rank: 14, played: 2, won: 0, drawn: 1, lost: 1, gf: 1, ga: 3, pts: 1, form: ["L", "D"] },
    { slug: "nottingham-forest", rank: 15, played: 2, won: 0, drawn: 1, lost: 1, gf: 1, ga: 3, pts: 1, form: ["L", "D"] },
    { slug: "crystal-palace", rank: 16, played: 2, won: 0, drawn: 1, lost: 1, gf: 0, ga: 2, pts: 1, form: ["L", "D"] },
    { slug: "manchester-united", rank: 17, played: 2, won: 0, drawn: 0, lost: 2, gf: 1, ga: 4, pts: 0, form: ["L", "L"] },
    { slug: "coventry-city", rank: 18, played: 2, won: 0, drawn: 0, lost: 2, gf: 0, ga: 5, pts: 0, form: ["L", "L"] },
    { slug: "tottenham-hotspur", rank: 19, played: 2, won: 0, drawn: 0, lost: 2, gf: 0, ga: 5, pts: 0, form: ["L", "L"] },
    { slug: "aston-villa", rank: 20, played: 2, won: 0, drawn: 0, lost: 2, gf: 1, ga: 7, pts: 0, form: ["L", "L"] },
  ];

  for (const row of demoTable) {
    const team = bySlug[row.slug];
    if (!team) continue;
    const existing = await db.query.standings.findFirst({
      where: (s, { and, eq: e }) => and(e(s.season, CURRENT_SEASON), e(s.teamId, team.id)),
    });
    const values = {
      season: CURRENT_SEASON,
      teamId: team.id,
      rank: row.rank,
      played: row.played,
      won: row.won,
      drawn: row.drawn,
      lost: row.lost,
      goalsFor: row.gf,
      goalsAgainst: row.ga,
      goalDiff: row.gf - row.ga,
      points: row.pts,
      form: row.form,
      updatedAt: new Date(),
    };
    if (existing) {
      await db.update(standings).set(values).where(eq(standings.id, existing.id));
    } else {
      await db.insert(standings).values(values);
    }
  }

  // Refresh demo transfer board (complete summer 2026 European window)
  await db.delete(transfers);
  const transferSeed = TRANSFER_SEED_2026;
  await db.insert(transfers).values(
    transferSeed
      .map((t) => {
        const team = bySlug[t.teamSlug];
        if (!team) return null;
        return {
          teamId: team.id,
          playerName: t.playerName,
          direction: t.direction,
          status: t.status,
          fromClub: t.fromClub,
          toClub: t.toClub,
          feeLabel: t.feeLabel,
          summary: t.summary,
          buyVotes: t.buyVotes,
          sellVotes: t.sellVotes,
        };
      })
      .filter((v): v is NonNullable<typeof v> => v != null),
  );
  console.log(`Seeded ${transferSeed.length} transfer rows.`);

  const arsenal = bySlug["arsenal"];
  const passwordHash = await hashPassword(demoPassword(localDb));

  const userIds: Record<string, string> = {};

  // Drop legacy fake personas if present
  const legacyHandles = ["fabrizio_romano", "north_london_press"];
  const legacyUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.handle, legacyHandles));
  if (legacyUsers.length > 0) {
    const legacyIds = legacyUsers.map((u) => u.id);
    await db.delete(follows).where(inArray(follows.followerId, legacyIds));
    await db.delete(follows).where(inArray(follows.followingId, legacyIds));
    await db.delete(likes).where(inArray(likes.userId, legacyIds));
    await db.delete(bookmarks).where(inArray(bookmarks.userId, legacyIds));
    await db.delete(pollVotes).where(inArray(pollVotes.userId, legacyIds));
    await db.delete(posts).where(inArray(posts.authorId, legacyIds));
    await db.delete(newsArticles).where(inArray(newsArticles.authorId, legacyIds));
    await db.delete(terraceReplies).where(inArray(terraceReplies.authorId, legacyIds));
    await db.delete(terraceTopics).where(inArray(terraceTopics.authorId, legacyIds));
    await db.delete(users).where(inArray(users.id, legacyIds));
    console.log(`Removed legacy personas: ${legacyHandles.join(", ")}`);
  }

  for (const du of Object.values(PERSONAS)) {
    const team = du.teamSlug ? bySlug[du.teamSlug] : undefined;
    const existing = await db.query.users.findFirst({
      where: eq(users.handle, du.handle),
    });
    if (existing) {
      userIds[du.handle] = existing.id;
      await db
        .update(users)
        .set({
          displayName: du.displayName,
          teamId: team?.id ?? null,
          role: du.role,
          avatarUrl: du.avatarUrl,
          bio: du.bio,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id));
    } else {
      const [created] = await db
        .insert(users)
        .values({
          email: du.email,
          handle: du.handle,
          displayName: du.displayName,
          passwordHash,
          teamId: team?.id ?? null,
          role: du.role,
          avatarUrl: du.avatarUrl,
          bio: du.bio,
        })
        .returning();
      userIds[du.handle] = created.id;
    }
  }

  // Follow graph from shared persona config
  for (const [ownerHandle, entries] of Object.entries(PROFILE_FOLLOWING)) {
    const followerId = userIds[ownerHandle];
    if (!followerId) continue;
    for (const entry of entries) {
      const followingId = userIds[entry.handle];
      if (!followingId || followerId === followingId) continue;
      const existing = await db.query.follows.findFirst({
        where: (f, { and, eq: e }) =>
          and(e(f.followerId, followerId), e(f.followingId, followingId)),
      });
      if (!existing) {
        await db.insert(follows).values({ followerId, followingId });
      }
    }
  }
  console.log("Seeded users and follow graph.");

  // Refresh social content for all clubs
  await db.delete(terraceReplies);
  await db.delete(terraceTopics);
  await db.delete(newsArticles);
  await db.delete(likes);
  await db.delete(bookmarks);
  await db.delete(pollVotes);
  await db.delete(posts);

  const social = buildClubSocialSeed(userIds, bySlug);
  if (social.posts.length > 0) {
    await db.insert(posts).values(social.posts);
    console.log(`Seeded ${social.posts.length} feed posts.`);
  }
  if (social.news.length > 0) {
    await db.insert(newsArticles).values(social.news);
    console.log(`Seeded ${social.news.length} news articles.`);
  }
  if (social.topics.length > 0) {
    const insertedTopics = await db.insert(terraceTopics).values(social.topics).returning();
    if (social.deskId && insertedTopics[0]) {
      await db.insert(terraceReplies).values({
        topicId: insertedTopics[0].id,
        authorId: social.deskId,
        body: "Good thread — keep it about the football.",
      });
      await db
        .update(terraceTopics)
        .set({ replyCount: 1 })
        .where(eq(terraceTopics.id, insertedTopics[0].id));
    }
    console.log(`Seeded ${social.topics.length} terrace topics.`);
  }

  const existingFixtureRows = await db.select({ id: fixtures.id }).from(fixtures).limit(1);
  if (existingFixtureRows.length === 0) {
    const teamIdBySlug = Object.fromEntries(allTeams.map((t) => [t.slug, t.id]));
    for (const fx of fallbackFixtures(teamIdBySlug)) {
      await db.insert(fixtures).values(fx);
    }
    console.log("Seeded fallback fixtures.");
  }

  if (arsenal) {
    const existingPlayers = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.teamId, arsenal.id))
      .limit(1);
    if (existingPlayers.length === 0) {
      await db.insert(players).values(
        ARSENAL_SQUAD.map((p) => ({
          teamId: arsenal.id,
          name: p.name,
          shortName: p.shortName,
          position: p.position,
          shirtNumber: p.shirtNumber,
          apiFootballId: p.apiFootballId,
          photoUrl: plPlayerPhotoUrl(p.apiFootballId),
          active: true,
        })),
      );
      console.log("Seeded Arsenal squad.");
    }
  }

  const syncResult = await syncIfConfigured();
  if (syncResult) {
    console.log(
      `API-Football sync: ${syncResult.standings} standings, ${syncResult.fixtures} fixtures.`,
    );
  } else {
    console.log("API_FOOTBALL_KEY not set — using seeded standings/fixtures.");
  }

  console.log("Seed complete.");
  await pool.end();
}

main().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});
