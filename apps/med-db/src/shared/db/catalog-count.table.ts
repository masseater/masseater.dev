import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const songUse = sqliteTable(
  "song_use",
  {
    songId: integer("song_id").primaryKey(),
    uses: integer().notNull(),
  },
  (table) => [index("song_use_uses_idx").on(table.uses)],
);

export const videoPartCount = sqliteTable(
  "video_part_count",
  {
    videoId: integer("video_id").primaryKey(),
    parts: integer().notNull(),
  },
  (table) => [index("video_part_count_parts_idx").on(table.parts)],
);

export const catalogTotal = sqliteTable("catalog_total", {
  name: text({ enum: ["songs", "videos", "parts", "people"] }).primaryKey(),
  value: integer().notNull(),
});

export const personCredit = sqliteTable(
  "person_credit",
  {
    personId: integer("person_id").primaryKey(),
    credits: integer().notNull(),
  },
  (table) => [index("person_credit_credits_idx").on(table.credits)],
);
