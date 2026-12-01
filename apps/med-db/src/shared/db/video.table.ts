import { searchKeyColumns } from "@masseater.dev/like-pattern/column";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const video = sqliteTable("video", {
  id: integer().primaryKey({ autoIncrement: true }),
  title: text().notNull(),
  kind: text({ enum: ["medley", "collab", "single", "other"] })
    .notNull()
    .default("medley"),
  videoId: text("video_id"),
  url: text().notNull(),
  uploader: text(),
  publishedAt: text("published_at"),
  thumbnailUrl: text("thumbnail_url"),
  comment: text(),
  partsOrdered: integer("parts_ordered", { mode: "boolean" }).notNull().default(false),
  ...searchKeyColumns,
});
