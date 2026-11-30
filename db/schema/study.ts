import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth";

export const studySets = pgTable(
  "study_sets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    /** Listed on /public, where anyone can view it and save a copy. */
    isPublic: boolean("is_public").notNull().default(false),
    /** The public set this one was copied from, if any. */
    sourceSetId: uuid("source_set_id").references(
      (): AnyPgColumn => studySets.id,
      { onDelete: "set null" },
    ),
    /** Fastest completed Match round, in milliseconds. */
    bestMatchMs: integer("best_match_ms"),
    lastStudiedAt: timestamp("last_studied_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("study_sets_user_idx").on(t.userId),
    index("study_sets_public_idx").on(t.isPublic, t.updatedAt),
    index("study_sets_source_idx").on(t.userId, t.sourceSetId),
  ],
);

export const CARD_STATUSES = ["new", "learning", "mastered"] as const;
export type CardStatus = (typeof CARD_STATUSES)[number];

export const cards = pgTable(
  "cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    setId: uuid("set_id")
      .notNull()
      .references(() => studySets.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    term: text("term").notNull(),
    definition: text("definition").notNull(),
    /** https:// URL or data:image URL (see lib/images.ts). */
    termImage: text("term_image"),
    definitionImage: text("definition_image"),
    status: text("status", { enum: CARD_STATUSES }).notNull().default("new"),
    timesCorrect: integer("times_correct").notNull().default(0),
    timesIncorrect: integer("times_incorrect").notNull().default(0),
    /**
     * Last RECENT_RESULTS_LIMIT graded answers (Learn and Quiz), oldest
     * first: "1" = correct, "0" = wrong. See lib/study/accuracy.ts.
     */
    recentResults: text("recent_results").notNull().default(""),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
  },
  (t) => [index("cards_set_idx").on(t.setId, t.position)],
);

export type StudySet = typeof studySets.$inferSelect;
export type Card = typeof cards.$inferSelect;
