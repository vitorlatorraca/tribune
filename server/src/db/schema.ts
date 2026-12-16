import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["fan", "journalist", "admin"]);
export const postKindEnum = pgEnum("post_kind", [
  "text",
  "image",
  "quote",
  "scoreboard",
  "poll",
]);
export const fixtureStatusEnum = pgEnum("fixture_status", [
  "scheduled",
  "live",
  "finished",
  "postponed",
  "cancelled",
]);
export const transferStatusEnum = pgEnum("transfer_status", [
  "rumour",
  "close",
  "agreed",
  "confirmed",
  "done",
  "rejected",
]);
export const transferDirectionEnum = pgEnum("transfer_direction", ["in", "out"]);
export const formResultEnum = pgEnum("form_result", ["W", "D", "L"]);

export const teams = pgTable("teams", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  shortName: varchar("short_name", { length: 8 }).notNull(),
  apiFootballId: integer("api_football_id").notNull().unique(),
  stadium: varchar("stadium", { length: 120 }),
  city: varchar("city", { length: 80 }),
  primaryColor: varchar("primary_color", { length: 16 }),
  secondaryColor: varchar("secondary_color", { length: 16 }),
  crestPath: varchar("crest_path", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    handle: varchar("handle", { length: 40 }).notNull(),
    displayName: varchar("display_name", { length: 80 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    teamId: uuid("team_id").references(() => teams.id),
    role: userRoleEnum("role").default("fan").notNull(),
    avatarUrl: text("avatar_url"),
    coverUrl: text("cover_url"),
    bio: varchar("bio", { length: 280 }),
    resetToken: varchar("reset_token", { length: 128 }),
    resetTokenExpiresAt: timestamp("reset_token_expires_at", { withTimezone: true }),
    // Null until the address is confirmed. Only enforced when transactional
    // email is configured (RESEND_API_KEY + EMAIL_FROM); see routes/auth.ts.
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    // SHA-256 hash of the verification token, never the token itself.
    emailVerificationToken: varchar("email_verification_token", { length: 128 }),
    emailVerificationExpiresAt: timestamp("email_verification_expires_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("users_email_uidx").on(t.email),
    uniqueIndex("users_handle_uidx").on(t.handle),
  ],
);

export const fixtures = pgTable("fixtures", {
  id: uuid("id").defaultRandom().primaryKey(),
  apiFootballId: integer("api_football_id").unique(),
  season: integer("season").notNull(),
  competition: varchar("competition", { length: 80 }).notNull().default("Premier League"),
  round: varchar("round", { length: 64 }),
  kickoffAt: timestamp("kickoff_at", { withTimezone: true }).notNull(),
  status: fixtureStatusEnum("status").default("scheduled").notNull(),
  homeTeamId: uuid("home_team_id")
    .references(() => teams.id)
    .notNull(),
  awayTeamId: uuid("away_team_id")
    .references(() => teams.id)
    .notNull(),
  homeScore: integer("home_score"),
  awayScore: integer("away_score"),
  venue: varchar("venue", { length: 120 }),
  broadcasters: jsonb("broadcasters").$type<string[]>().default([]),
  raw: jsonb("raw"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const standings = pgTable(
  "standings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    season: integer("season").notNull(),
    teamId: uuid("team_id")
      .references(() => teams.id)
      .notNull(),
    rank: integer("rank").notNull(),
    played: integer("played").notNull().default(0),
    won: integer("won").notNull().default(0),
    drawn: integer("drawn").notNull().default(0),
    lost: integer("lost").notNull().default(0),
    goalsFor: integer("goals_for").notNull().default(0),
    goalsAgainst: integer("goals_against").notNull().default(0),
    goalDiff: integer("goal_diff").notNull().default(0),
    points: integer("points").notNull().default(0),
    form: jsonb("form").$type<Array<"W" | "D" | "L">>().default([]),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("standings_season_team_uidx").on(t.season, t.teamId)],
);

export const players = pgTable("players", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id")
    .references(() => teams.id)
    .notNull(),
  apiFootballId: integer("api_football_id"),
  name: varchar("name", { length: 120 }).notNull(),
  shortName: varchar("short_name", { length: 80 }),
  position: varchar("position", { length: 40 }),
  shirtNumber: integer("shirt_number"),
  photoUrl: text("photo_url"),
  active: boolean("active").default(true).notNull(),
});

export type PostMetadata = {
  scoreboard?: {
    competition: string;
    homeSlug: string;
    awaySlug: string;
    homeScore: number;
    awayScore: number;
    status: "live" | "finished";
    minute?: number;
  };
  quote?: {
    title: string;
    source: string;
    url?: string;
  };
  pollCounts?: number[];
};

export const posts = pgTable("posts", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorId: uuid("author_id")
    .references(() => users.id)
    .notNull(),
  kind: postKindEnum("kind").default("text").notNull(),
  body: varchar("body", { length: 280 }).notNull(),
  imageUrl: text("image_url"),
  pollOptions: jsonb("poll_options").$type<string[]>(),
  metadata: jsonb("metadata").$type<PostMetadata>(),
  fixtureId: uuid("fixture_id").references(() => fixtures.id),
  quotedNewsId: uuid("quoted_news_id"),
  likeCount: integer("like_count").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pollVotes = pgTable(
  "poll_votes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id")
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    optionIndex: integer("option_index").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("poll_votes_user_post_uidx").on(t.userId, t.postId)],
);

export const follows = pgTable(
  "follows",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    followerId: uuid("follower_id")
      .references(() => users.id)
      .notNull(),
    followingId: uuid("following_id")
      .references(() => users.id)
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("follows_pair_uidx").on(t.followerId, t.followingId)],
);

export const likes = pgTable(
  "likes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    postId: uuid("post_id")
      .references(() => posts.id)
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("likes_user_post_uidx").on(t.userId, t.postId)],
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    postId: uuid("post_id")
      .references(() => posts.id)
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("bookmarks_user_post_uidx").on(t.userId, t.postId)],
);

export const fanRatings = pgTable(
  "fan_ratings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fixtureId: uuid("fixture_id")
      .references(() => fixtures.id)
      .notNull(),
    playerId: uuid("player_id")
      .references(() => players.id)
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    score: numeric("score", { precision: 3, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fan_ratings_unique_uidx").on(t.fixtureId, t.playerId, t.userId),
  ],
);

export const newsArticles = pgTable("news_articles", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorId: uuid("author_id")
    .references(() => users.id)
    .notNull(),
  teamId: uuid("team_id")
    .references(() => teams.id)
    .notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 220 }).notNull().unique(),
  excerpt: varchar("excerpt", { length: 320 }),
  body: text("body").notNull(),
  coverUrl: text("cover_url"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const transfers = pgTable("transfers", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id")
    .references(() => teams.id)
    .notNull(),
  playerName: varchar("player_name", { length: 120 }).notNull(),
  direction: transferDirectionEnum("direction").notNull(),
  status: transferStatusEnum("status").default("rumour").notNull(),
  fromClub: varchar("from_club", { length: 120 }),
  toClub: varchar("to_club", { length: 120 }),
  feeLabel: varchar("fee_label", { length: 80 }),
  summary: text("summary"),
  sellVotes: integer("sell_votes").default(0).notNull(),
  buyVotes: integer("buy_votes").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const terraceTopics = pgTable("terrace_topics", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id")
    .references(() => teams.id)
    .notNull(),
  authorId: uuid("author_id")
    .references(() => users.id)
    .notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  replyCount: integer("reply_count").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const terraceReplies = pgTable("terrace_replies", {
  id: uuid("id").defaultRandom().primaryKey(),
  topicId: uuid("topic_id")
    .references(() => terraceTopics.id)
    .notNull(),
  authorId: uuid("author_id")
    .references(() => users.id)
    .notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const transferVoteEnum = pgEnum("transfer_vote", ["sell", "buy"]);

export const transferVotes = pgTable(
  "transfer_votes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    transferId: uuid("transfer_id")
      .references(() => transfers.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    vote: transferVoteEnum("vote").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("transfer_votes_user_uidx").on(t.transferId, t.userId)],
);

export const journalistAppStatusEnum = pgEnum("journalist_app_status", [
  "pending",
  "approved",
  "rejected",
]);

export const journalistApplications = pgTable("journalist_applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  teamId: uuid("team_id")
    .references(() => teams.id)
    .notNull(),
  pitch: text("pitch").notNull(),
  portfolioUrl: text("portfolio_url"),
  status: journalistAppStatusEnum("status").default("pending").notNull(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Rate-limit counters for auth routes (see lib/rate-limit.ts). */
export const authAttempts = pgTable("auth_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});
