import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** @hime5 task-cache.spending.table.spending */
export const spending = sqliteTable(
  "spending",
  {
    day: text("day").notNull(),
    kind: text("kind").notNull(),
    used: integer("used").notNull(),
  },
  (table) => [primaryKey({ columns: [table.day, table.kind] })],
);
