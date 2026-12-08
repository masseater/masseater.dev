import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** @hime5 watashi-mcp.owner-trait.table.trait-kinds */
export const TRAIT_KINDS = [
  "rule",
  "preference",
  "stack",
  "workstyle",
  "communication",
  "value",
  "background",
] as const;

/** @hime5 watashi-mcp.owner-trait.table.trait-statuses-by-name */
export const TRAIT_STATUS = {
  active: "active",
  superseded: "superseded",
  retracted: "retracted",
} as const;

/** @hime5 watashi-mcp.owner-trait.table.trait-statuses */
export const TRAIT_STATUSES = [
  TRAIT_STATUS.active,
  TRAIT_STATUS.superseded,
  TRAIT_STATUS.retracted,
] as const;

/** @hime5 watashi-mcp.owner-trait.table.stances-by-name */
export const STANCE = {
  supports: "supports",
  contradicts: "contradicts",
} as const;

/** @hime5 watashi-mcp.owner-trait.table.stances */
export const STANCES = [STANCE.supports, STANCE.contradicts] as const;

/** @hime5 watashi-mcp.owner-trait.table.stores-by-name */
export const TRAIT_STORE = {
  memory: "memory",
  life: "life",
} as const;

/** @hime5 watashi-mcp.owner-trait.table.stores */
const STORES = [TRAIT_STORE.memory, TRAIT_STORE.life] as const;

export type Store = (typeof STORES)[number];

/** @hime5 watashi-mcp.owner-trait.table.trait-origins-by-name */
export const TRAIT_ORIGIN = {
  conversation: "conversation",
} as const;

/** @hime5 watashi-mcp.owner-trait.table.trait-origins */
export const TRAIT_ORIGINS = [...STORES, TRAIT_ORIGIN.conversation] as const;

/** @hime5 watashi-mcp.owner-trait.table.owner-trait */
export const ownerTrait = sqliteTable(
  "owner_trait",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    kind: text("kind", { enum: TRAIT_KINDS }).notNull(),
    scope: text("scope").notNull(),
    statement: text("statement").notNull(),
    why: text("why").notNull().default(""),
    status: text("status", { enum: TRAIT_STATUSES }).notNull(),
    supersededBy: integer("superseded_by"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("owner_trait_status_idx").on(table.status, table.kind)],
);

/** @hime5 watashi-mcp.owner-trait.table.owner-trait-evidence */
export const ownerTraitEvidence = sqliteTable(
  "owner_trait_evidence",
  {
    traitId: integer("trait_id").notNull(),
    source: text("source").notNull(),
    quote: text("quote").notNull(),
    stance: text("stance", { enum: STANCES }).notNull(),
    scope: text("scope").notNull(),
    observedAt: text("observed_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.traitId, table.source] }),
    index("owner_trait_evidence_source_idx").on(table.source),
  ],
);

/** @hime5 watashi-mcp.owner-trait.table.owner-trait-vector */
export const ownerTraitVector = sqliteTable("owner_trait_vector", {
  traitId: integer("trait_id").primaryKey(),
  vector: text("vector").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** @hime5 watashi-mcp.owner-trait.table.owner-trait-ja */
export const ownerTraitJa = sqliteTable("owner_trait_ja", {
  traitId: integer("trait_id").primaryKey(),
  sourceStatement: text("source_statement").notNull(),
  sourceWhy: text("source_why").notNull(),
  statement: text("statement").notNull(),
  why: text("why").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** @hime5 watashi-mcp.owner-trait.table.trait-cursor */
export const traitCursor = sqliteTable("trait_cursor", {
  origin: text("origin", { enum: TRAIT_ORIGINS }).primaryKey(),
  position: text("position").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type OwnerTrait = typeof ownerTrait.$inferSelect;

export type OwnerTraitEvidence = typeof ownerTraitEvidence.$inferSelect;

export type OwnerTraitJa = typeof ownerTraitJa.$inferSelect;

export type TraitKind = OwnerTrait["kind"];

export type TraitStatus = OwnerTrait["status"];

export type Stance = OwnerTraitEvidence["stance"];

export type TraitOrigin = (typeof TRAIT_ORIGINS)[number];
