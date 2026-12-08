import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { LIFE_RECORDS } from "./life-record.table.ts";

/** @hime5 watashi-mcp.revision.table.revision-entities-by-name */
export const REVISION_ENTITY = {
  memory: "memory",
  ownerTrait: "owner_trait",
} as const;

/** @hime5 watashi-mcp.revision.table.revision-entities */
export const REVISION_ENTITIES = [
  ...LIFE_RECORDS,
  REVISION_ENTITY.memory,
  REVISION_ENTITY.ownerTrait,
] as const;

/** @hime5 watashi-mcp.revision.table.revision-ops-by-name */
export const REVISION_OP = {
  create: "create",
  update: "update",
  restore: "restore",
  retract: "retract",
} as const;

/** @hime5 watashi-mcp.revision.table.revision-ops */
export const REVISION_OPS = [
  REVISION_OP.create,
  REVISION_OP.update,
  REVISION_OP.restore,
  REVISION_OP.retract,
] as const;

/** @hime5 watashi-mcp.revision.table.revision */
export const revision = sqliteTable(
  "revision",
  {
    entity: text("entity", { enum: REVISION_ENTITIES }).notNull(),
    entityId: text("entity_id").notNull(),
    rev: integer("rev").notNull(),
    op: text("op", { enum: REVISION_OPS }).notNull(),
    body: text("body").notNull(),
    actor: text("actor").notNull(),
    at: text("at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.entity, table.entityId, table.rev] })],
);

export type Revision = typeof revision.$inferSelect;

export type RevisionEntity = Revision["entity"];

export type RevisionOp = Revision["op"];
