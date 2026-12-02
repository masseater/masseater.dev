import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const usageCalls = sqliteTable(
  "usage_calls",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    day: text("day").notNull(),
    repository: text("repository").notNull(),
    library: text("library").notNull(),
    version: text("version").notNull(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    calls: integer("calls").notNull(),
  },
  (table) => [index("usage_calls_day_idx").on(table.day, table.id)],
);
