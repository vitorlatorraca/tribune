import express from "express";
import session from "express-session";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db/index.js";
import { requireEnv } from "./lib/env.js";
import { loadUser } from "./middleware/session.js";
import { requireSameOrigin } from "./middleware/origin.js";
import { authRouter } from "./routes/auth.js";
import { feedRouter } from "./routes/feed.js";
import { usersRouter } from "./routes/users.js";
import { fixturesRouter } from "./routes/fixtures.js";
import { newsRouter } from "./routes/news.js";
import { ratingsRouter } from "./routes/ratings.js";
import { syncRouter } from "./routes/sync.js";
import { teamsRouter } from "./routes/teams.js";
import { terraceRouter } from "./routes/terrace.js";
import { transfersRouter } from "./routes/transfers.js";

const PgSession = connectPgSimple(session);

export function createApp() {
  const app = express();
  const isProd = process.env.NODE_ENV === "production";
  // Front end and API share one origin (Vite proxy locally, rewrites on Vercel).
  // CORS is only needed when the front end lives on another origin.
  const clientOrigin = process.env.CLIENT_ORIGIN;

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  // API responses are JSON only, so the strictest defaults apply here.
  app.use(helmet());
  if (clientOrigin) {
    app.use(
      cors({
        origin: clientOrigin,
        credentials: true,
      }),
    );
  }
  app.use(requireSameOrigin);
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  const sessionStore = process.env.DATABASE_URL
    ? new PgSession({
        pool,
        tableName: "session",
        createTableIfMissing: true,
      })
    : undefined;

  app.use(
    session({
      store: sessionStore,
      name: "tribune.sid",
      secret: requireEnv("SESSION_SECRET", "dev-only-change-me"),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        // Lax blocks the cookie on cross-site POSTs. Only set
        // SESSION_COOKIE_SAMESITE=none if the front end moves to another domain.
        sameSite: process.env.SESSION_COOKIE_SAMESITE === "none" ? "none" : "lax",
        secure: isProd,
        maxAge: 1000 * 60 * 60 * 24 * 14,
      },
    }),
  );

  // Health check answers before the session/user lookup, so it costs no queries.
  // `?deep=1` also pings Postgres (2s cap) to tell "function up, DB down" apart.
  app.get("/api/health", async (req, res) => {
    const base = { ok: true, product: "Tribune", competition: "Premier League" };
    if (req.query.deep !== "1") {
      res.json(base);
      return;
    }
    try {
      await Promise.race([
        pool.query("select 1"),
        new Promise((_, reject) => setTimeout(() => reject(new Error("db timeout")), 2000)),
      ]);
      res.json({ ...base, db: "ok" });
    } catch {
      res.status(503).json({ ...base, ok: false, db: "unreachable" });
    }
  });

  app.use(loadUser);

  app.use("/api/auth", authRouter);
  app.use("/api/teams", teamsRouter);
  app.use("/api/feed", feedRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/fixtures", fixturesRouter);
  app.use("/api/ratings", ratingsRouter);
  app.use("/api/transfers", transfersRouter);
  app.use("/api/terrace", terraceRouter);
  app.use("/api/news", newsRouter);
  app.use("/api/cron", syncRouter);

  // Unknown API routes answer JSON, not Express's default HTML 404.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err);
      res.status(500).json({ error: "Internal server error" });
    },
  );

  return app;
}
