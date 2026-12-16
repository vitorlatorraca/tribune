import { Router } from "express";
import { z } from "zod";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "../db/index.js";
import { teams, transfers, transferVotes } from "../db/schema.js";
import type { AuthedRequest } from "../middleware/session.js";
import { requireAuth } from "../middleware/session.js";
import { uuidParam } from "../lib/validate.js";

export const transfersRouter = Router();
transfersRouter.param("id", uuidParam);

const listQuerySchema = z.object({
  teamSlug: z.string().trim().min(1).max(80).optional(),
  status: z
    .enum(["rumour", "close", "agreed", "confirmed", "done", "rejected"])
    .optional(),
  direction: z.enum(["in", "out"]).optional(),
  q: z.string().trim().min(1).max(80).optional(),
  // The full window board is a few hundred rows; cap keeps the payload sane
  // without silently truncating the page the way the old fixed 100 did.
  limit: z.coerce.number().int().min(1).max(1000).default(600),
});

transfersRouter.get("/", async (req: AuthedRequest, res, next) => {
  try {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid transfer filters",
        fields: parsed.error.issues.map((i) => i.path.join(".")),
      });
      return;
    }
    const { teamSlug, status, direction, q, limit } = parsed.data;
    const viewerId = req.user?.id;

    let teamFilter: string | undefined;
    if (teamSlug) {
      const team = await db.query.teams.findFirst({ where: eq(teams.slug, teamSlug) });
      if (!team) {
        res.status(404).json({ error: "Club not found" });
        return;
      }
      teamFilter = team.id;
    }

    const conditions = [
      teamFilter ? eq(transfers.teamId, teamFilter) : undefined,
      status ? eq(transfers.status, status) : undefined,
      direction ? eq(transfers.direction, direction) : undefined,
      q
        ? or(
            ilike(transfers.playerName, `%${q}%`),
            ilike(transfers.fromClub, `%${q}%`),
            ilike(transfers.toClub, `%${q}%`),
          )
        : undefined,
    ].filter(Boolean);

    const rows = await db
      .select({
        transfer: transfers,
        team: {
          id: teams.id,
          slug: teams.slug,
          name: teams.name,
          shortName: teams.shortName,
        },
      })
      .from(transfers)
      .innerJoin(teams, eq(transfers.teamId, teams.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(transfers.updatedAt))
      .limit(limit);

    const myVotes = new Map<string, "sell" | "buy">();
    if (viewerId && rows.length > 0) {
      const votes = await db
        .select()
        .from(transferVotes)
        .where(eq(transferVotes.userId, viewerId));
      for (const v of votes) myVotes.set(v.transferId, v.vote);
    }

    res.json({
      total: rows.length,
      transfers: rows.map(({ transfer: t, team }) => ({
        id: t.id,
        playerName: t.playerName,
        direction: t.direction,
        status: t.status,
        fromClub: t.fromClub,
        toClub: t.toClub,
        feeLabel: t.feeLabel,
        summary: t.summary,
        sellVotes: t.sellVotes,
        buyVotes: t.buyVotes,
        myVote: myVotes.get(t.id) ?? null,
        team,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
});

const voteSchema = z.object({
  vote: z.enum(["sell", "buy"]),
});

transfersRouter.post("/:id/vote", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const { vote } = voteSchema.parse(req.body);
    const userId = req.user!.id;
    // Lock the transfer row so concurrent votes can't overwrite each other.
    const result = await db.transaction(async (tx) => {
      const [transfer] = await tx
        .select()
        .from(transfers)
        .where(eq(transfers.id, req.params.id))
        .for("update");
      if (!transfer) return null;

      const [existing] = await tx
        .select()
        .from(transferVotes)
        .where(and(eq(transferVotes.transferId, transfer.id), eq(transferVotes.userId, userId)))
        .limit(1);

      let sell = transfer.sellVotes;
      let buy = transfer.buyVotes;
      if (existing?.vote === vote) return { sell, buy };

      if (existing) {
        if (existing.vote === "sell") sell = Math.max(0, sell - 1);
        else buy = Math.max(0, buy - 1);
        await tx.update(transferVotes).set({ vote }).where(eq(transferVotes.id, existing.id));
      } else {
        await tx.insert(transferVotes).values({ transferId: transfer.id, userId, vote });
      }
      if (vote === "sell") sell += 1;
      else buy += 1;

      await tx
        .update(transfers)
        .set({ sellVotes: sell, buyVotes: buy, updatedAt: new Date() })
        .where(eq(transfers.id, transfer.id));
      return { sell, buy };
    });

    if (!result) {
      res.status(404).json({ error: "Transfer not found" });
      return;
    }
    const { sell, buy } = result;
    res.json({ sellVotes: sell, buyVotes: buy, myVote: vote });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "vote must be sell or buy" });
      return;
    }
    next(err);
  }
});
