import { Router } from "express";
import { z } from "zod";
import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { CURRENT_SEASON } from "@tribune/shared";
import { db } from "../db/index.js";
import { fixtures, teams } from "../db/schema.js";
import {
  fetchFixtureById,
  fetchFixtureEvents,
  fetchFixtureStats,
  getApiFootballKey,
} from "../lib/api-football.js";
import { toFixtureDto } from "../lib/fixtures-mapper.js";
import { uuidParam } from "../lib/validate.js";

export const fixturesRouter = Router();
fixturesRouter.param("matchId", uuidParam);

const filterSchema = z.enum(["all", "upcoming", "results"]);

async function loadTeamMap() {
  const rows = await db.select().from(teams);
  const byId = Object.fromEntries(rows.map((t) => [t.id, t]));
  const bySlug = Object.fromEntries(rows.map((t) => [t.slug, t]));
  return { byId, bySlug, rows };
}

fixturesRouter.get("/", async (req, res, next) => {
  try {
    const filter = filterSchema.parse(req.query.filter ?? "all");
    const teamSlug = typeof req.query.teamSlug === "string" ? req.query.teamSlug : undefined;
    const competition =
      typeof req.query.competition === "string" ? req.query.competition : undefined;

    const { byId, bySlug } = await loadTeamMap();
    const clubTeam = teamSlug ? bySlug[teamSlug] : undefined;

    const conditions = [eq(fixtures.season, CURRENT_SEASON)];

    if (filter === "upcoming") {
      conditions.push(inArray(fixtures.status, ["scheduled", "live"]));
    } else if (filter === "results") {
      conditions.push(eq(fixtures.status, "finished"));
    }

    if (competition) {
      conditions.push(eq(fixtures.competition, competition));
    }

    if (clubTeam) {
      conditions.push(
        or(eq(fixtures.homeTeamId, clubTeam.id), eq(fixtures.awayTeamId, clubTeam.id))!,
      );
    }

    const rows = await db
      .select()
      .from(fixtures)
      .where(and(...conditions))
      .orderBy(filter === "results" ? desc(fixtures.kickoffAt) : asc(fixtures.kickoffAt))
      .limit(200);

    const dtos = rows
      .map((fx) => {
        const home = byId[fx.homeTeamId];
        const away = byId[fx.awayTeamId];
        if (!home || !away) return null;
        return toFixtureDto(
          fx,
          {
            id: home.id,
            slug: home.slug,
            name: home.name,
            shortName: home.shortName,
          },
          {
            id: away.id,
            slug: away.slug,
            name: away.name,
            shortName: away.shortName,
          },
          clubTeam?.id,
        );
      })
      .filter(Boolean);

    const competitions = [...new Set(rows.map((r) => r.competition))].sort();

    res.json({
      season: CURRENT_SEASON,
      filter,
      competitions,
      fixtures: dtos,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Invalid filter" });
      return;
    }
    next(err);
  }
});

fixturesRouter.get("/:matchId", async (req, res, next) => {
  try {
    const { byId, bySlug } = await loadTeamMap();
    const row = await db.query.fixtures.findFirst({
      where: eq(fixtures.id, req.params.matchId),
    });

    if (!row) {
      res.status(404).json({ error: "Fixture not found" });
      return;
    }

    const home = byId[row.homeTeamId];
    const away = byId[row.awayTeamId];
    if (!home || !away) {
      res.status(404).json({ error: "Teams not found" });
      return;
    }

    let events: Array<{
      minute: number;
      teamSlug: string | null;
      player: string | null;
      type: string;
      detail: string;
    }> = [];
    let statistics: Array<{
      teamSlug: string | null;
      teamName: string;
      stats: Array<{ label: string; value: string }>;
    }> = [];

    if (row.apiFootballId && getApiFootballKey()) {
      try {
        const [apiFx, apiEvents, apiStats] = await Promise.all([
          fetchFixtureById(row.apiFootballId),
          fetchFixtureEvents(row.apiFootballId),
          fetchFixtureStats(row.apiFootballId),
        ]);

        if (apiFx) {
          await db
            .update(fixtures)
            .set({
              homeScore: apiFx.goals.home,
              awayScore: apiFx.goals.away,
              status: row.status,
              raw: apiFx as unknown as Record<string, unknown>,
              updatedAt: new Date(),
            })
            .where(eq(fixtures.id, row.id));
          row.homeScore = apiFx.goals.home;
          row.awayScore = apiFx.goals.away;
        }

        events = apiEvents.map((e) => {
          const team = Object.values(byId).find((t) => t.apiFootballId === e.team.id);
          return {
            minute: (e.time.elapsed ?? 0) + (e.time.extra ?? 0),
            teamSlug: team?.slug ?? null,
            player: e.player.name,
            type: e.type,
            detail: e.detail,
          };
        });

        statistics = apiStats.map((s) => {
          const team = Object.values(byId).find((t) => t.apiFootballId === s.team.id);
          return {
            teamSlug: team?.slug ?? null,
            teamName: s.team.name,
            stats: s.statistics
              .slice(0, 8)
              .map((st) => ({
                label: st.type,
                value: st.value == null ? "—" : String(st.value),
              })),
          };
        });
      } catch (err) {
        console.warn("Live fixture enrich failed:", err);
      }
    }

    const base = toFixtureDto(
      row,
      {
        id: home.id,
        slug: home.slug,
        name: home.name,
        shortName: home.shortName,
      },
      {
        id: away.id,
        slug: away.slug,
        name: away.name,
        shortName: away.shortName,
      },
    );

    res.json({
      fixture: {
        ...base,
        events,
        statistics,
      },
    });
  } catch (err) {
    next(err);
  }
});
