import { plPlayerPhotoUrl } from "@tribune/shared";
import { Router } from "express";
import { z } from "zod";
import { and, asc, desc, eq, or, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { fanRatings, fixtures, players, teams } from "../db/schema.js";
import type { AuthedRequest } from "../middleware/session.js";
import { requireAuth } from "../middleware/session.js";
import { uuidParam } from "../lib/validate.js";

export const ratingsRouter = Router();
ratingsRouter.param("fixtureId", uuidParam);

async function resolveTeamBySlug(slug: string) {
  return db.query.teams.findFirst({ where: eq(teams.slug, slug) });
}

ratingsRouter.get("/matches", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const teamSlug = z.string().parse(req.query.teamSlug ?? req.user!.teamSlug);
    const team = await resolveTeamBySlug(teamSlug);
    if (!team) {
      res.status(404).json({ error: "Club not found" });
      return;
    }

    if (req.user!.teamSlug && req.user!.teamSlug !== teamSlug) {
      res.status(403).json({ error: "You can only rate your own club" });
      return;
    }

    const rows = await db
      .select()
      .from(fixtures)
      .where(
        and(
          eq(fixtures.status, "finished"),
          or(eq(fixtures.homeTeamId, team.id), eq(fixtures.awayTeamId, team.id)),
        ),
      )
      .orderBy(desc(fixtures.kickoffAt))
      .limit(20);

    const allTeams = await db.select().from(teams);
    const byId = Object.fromEntries(allTeams.map((t) => [t.id, t]));

    res.json({
      matches: rows.map((fx) => {
        const isHome = fx.homeTeamId === team.id;
        const opp = byId[isHome ? fx.awayTeamId : fx.homeTeamId];
        return {
          fixtureId: fx.id,
          kickoffAt: fx.kickoffAt.toISOString(),
          competition: fx.competition,
          opponentName: opp?.name ?? "Opponent",
          opponentSlug: opp?.slug ?? "unknown",
          homeScore: fx.homeScore,
          awayScore: fx.awayScore,
          isHome,
        };
      }),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "teamSlug required" });
      return;
    }
    next(err);
  }
});

ratingsRouter.get("/:fixtureId", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const fixture = await db.query.fixtures.findFirst({
      where: eq(fixtures.id, req.params.fixtureId),
    });
    if (!fixture || fixture.status !== "finished") {
      res.status(404).json({ error: "Finished fixture not found" });
      return;
    }

    const userTeamId = req.user!.teamId;
    if (!userTeamId) {
      res.status(400).json({ error: "Select a club first" });
      return;
    }

    const isHome = fixture.homeTeamId === userTeamId;
    const isAway = fixture.awayTeamId === userTeamId;
    if (!isHome && !isAway) {
      res.status(403).json({ error: "You can only rate your club's matches" });
      return;
    }

    const squad = await db
      .select()
      .from(players)
      .where(and(eq(players.teamId, userTeamId), eq(players.active, true)))
      .orderBy(asc(players.shirtNumber));

    const ratings = await db
      .select()
      .from(fanRatings)
      .where(eq(fanRatings.fixtureId, fixture.id));

    const byPlayer = new Map<
      string,
      { sum: number; count: number; yourScore: number | null }
    >();
    for (const r of ratings) {
      const cur = byPlayer.get(r.playerId) ?? { sum: 0, count: 0, yourScore: null };
      const score = Number(r.score);
      cur.sum += score;
      cur.count += 1;
      if (r.userId === req.user!.id) cur.yourScore = score;
      byPlayer.set(r.playerId, cur);
    }

    const playerDtos = squad.map((p) => {
      const agg = byPlayer.get(p.id);
      return {
        playerId: p.id,
        name: p.name,
        shortName: p.shortName,
        position: p.position,
        shirtNumber: p.shirtNumber,
        average: agg && agg.count > 0 ? Math.round((agg.sum / agg.count) * 100) / 100 : null,
        yourScore: agg?.yourScore ?? null,
        voteCount: agg?.count ?? 0,
        photoUrl:
          p.photoUrl ?? (p.apiFootballId != null ? plPlayerPhotoUrl(p.apiFootballId) : null),
        apiFootballId: p.apiFootballId,
      };
    });

    const rated = playerDtos.filter((p) => p.average != null);
    const crowdAverage =
      rated.length > 0
        ? Math.round(
            (rated.reduce((s, p) => s + (p.average ?? 0), 0) / rated.length) * 100,
          ) / 100
        : null;
    const yours = playerDtos.filter((p) => p.yourScore != null);
    const yourAverage =
      yours.length > 0
        ? Math.round(
            (yours.reduce((s, p) => s + (p.yourScore ?? 0), 0) / yours.length) * 100,
          ) / 100
        : null;

    const potm = [...rated].sort((a, b) => (b.average ?? 0) - (a.average ?? 0))[0];

    const allTeams = await db.select().from(teams);
    const byId = Object.fromEntries(allTeams.map((t) => [t.id, t]));
    const opp = byId[isHome ? fixture.awayTeamId : fixture.homeTeamId];

    res.json({
      fixtureId: fixture.id,
      kickoffAt: fixture.kickoffAt.toISOString(),
      competition: fixture.competition,
      opponentName: opp?.name ?? "Opponent",
      opponentSlug: opp?.slug ?? "unknown",
      homeScore: fixture.homeScore,
      awayScore: fixture.awayScore,
      isHome,
      yourAverage,
      crowdAverage,
      playerOfTheMatch: potm
        ? { playerId: potm.playerId, name: potm.name, average: potm.average! }
        : null,
      players: playerDtos,
    });
  } catch (err) {
    next(err);
  }
});

const rateSchema = z.object({
  playerId: z.string().uuid(),
  score: z
    .number()
    .min(1)
    .max(10)
    .refine((n) => Math.round(n * 4) === n * 4, "Score must be in steps of 0.25"),
});

ratingsRouter.post("/:fixtureId", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = rateSchema.parse(req.body);
    const fixture = await db.query.fixtures.findFirst({
      where: eq(fixtures.id, req.params.fixtureId),
    });
    if (!fixture || fixture.status !== "finished") {
      res.status(404).json({ error: "Finished fixture not found" });
      return;
    }

    const userTeamId = req.user!.teamId;
    if (!userTeamId) {
      res.status(400).json({ error: "Select a club first" });
      return;
    }
    if (fixture.homeTeamId !== userTeamId && fixture.awayTeamId !== userTeamId) {
      res.status(403).json({ error: "Not your club's match" });
      return;
    }

    const player = await db.query.players.findFirst({
      where: and(eq(players.id, body.playerId), eq(players.teamId, userTeamId)),
    });
    if (!player) {
      res.status(404).json({ error: "Player not in your club squad" });
      return;
    }

    const existing = await db.query.fanRatings.findFirst({
      where: and(
        eq(fanRatings.fixtureId, fixture.id),
        eq(fanRatings.playerId, body.playerId),
        eq(fanRatings.userId, req.user!.id),
      ),
    });

    const scoreStr = body.score.toFixed(2);
    if (existing) {
      await db.update(fanRatings).set({ score: scoreStr }).where(eq(fanRatings.id, existing.id));
    } else {
      await db.insert(fanRatings).values({
        fixtureId: fixture.id,
        playerId: body.playerId,
        userId: req.user!.id,
        score: scoreStr,
      });
    }

    res.json({ ok: true, score: body.score });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Score must be 1.0–10.0 in steps of 0.25" });
      return;
    }
    next(err);
  }
});
