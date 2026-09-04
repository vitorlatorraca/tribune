import { Router } from "express";
import { asc, eq } from "drizzle-orm";
import { CURRENT_SEASON } from "@tribune/shared";
import { db } from "../db/index.js";
import { standings, teams } from "../db/schema.js";

export const teamsRouter = Router();

teamsRouter.get("/", async (_req, res, next) => {
  try {
    const rows = await db.select().from(teams).orderBy(asc(teams.name));
    res.json({
      season: CURRENT_SEASON,
      teams: rows.map((t) => ({
        id: t.id,
        slug: t.slug,
        name: t.name,
        shortName: t.shortName,
        apiFootballId: t.apiFootballId,
        stadium: t.stadium,
        city: t.city,
        primaryColor: t.primaryColor,
        secondaryColor: t.secondaryColor,
        crestPath: t.crestPath,
      })),
    });
  } catch (err) {
    next(err);
  }
});

teamsRouter.get("/standings", async (_req, res, next) => {
  try {
    const rows = await db
      .select({
        rank: standings.rank,
        played: standings.played,
        won: standings.won,
        drawn: standings.drawn,
        lost: standings.lost,
        goalsFor: standings.goalsFor,
        goalsAgainst: standings.goalsAgainst,
        goalDiff: standings.goalDiff,
        points: standings.points,
        form: standings.form,
        team: {
          id: teams.id,
          slug: teams.slug,
          name: teams.name,
          shortName: teams.shortName,
        },
      })
      .from(standings)
      .innerJoin(teams, eq(standings.teamId, teams.id))
      .where(eq(standings.season, CURRENT_SEASON))
      .orderBy(asc(standings.rank));

    res.json({ season: CURRENT_SEASON, standings: rows });
  } catch (err) {
    next(err);
  }
});
