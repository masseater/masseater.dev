import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const publishQueue = sqliteTable(
  "publish_queue",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    key: text().notNull(),
    expand: integer({ mode: "boolean" }).notNull(),
  },
  (table) => [
    index("publish_queue_key_idx").on(table.key),
    index("publish_queue_order_idx").on(table.expand, table.id),
  ],
);
