import { sqliteTable, text } from "drizzle-orm/sqlite-core";

/** @hime5 task-cache.entries.table.public-namespaces */
export const publicNamespaces = sqliteTable("public_namespaces", {
  name: text("name").primaryKey(),
});
