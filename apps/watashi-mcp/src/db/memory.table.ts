import { searchKeyColumns } from "@masseater.dev/like-pattern/column";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { retractableColumns } from "./retractable.ts";

/** @hime5 watashi-mcp.memory.table.memory-kinds */
export const MEMORY_KINDS = ["note", "finding", "decision", "context"] as const;

/** @hime5 watashi-mcp.memory.table.no-group */
export const NO_GROUP = "";

/** @hime5 watashi-mcp.memory.table.memory */
export const memory = sqliteTable(
  "memory",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    project: text("project").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    content: text("content").notNull(),
    evidence: text("evidence").notNull().default("[]"),
    view: text("view").notNull().default(""),
    kind: text("kind", { enum: MEMORY_KINDS }).notNull().default("note"),
    tags: text("tags").notNull().default("[]"),
    sources: text("sources").notNull().default("[]"),
    asOf: text("as_of").notNull().default(""),
    groupName: text("group_name").notNull().default(NO_GROUP),
    ...searchKeyColumns,
    ...retractableColumns,
  },
  (table) => [uniqueIndex("memory_project_name_idx").on(table.project, table.name)],
);

export type Memory = typeof memory.$inferSelect;

export type MemoryKind = Memory["kind"];
