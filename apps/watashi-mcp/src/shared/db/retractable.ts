import { text } from "drizzle-orm/sqlite-core";

/** @hime5 watashi-mcp.retractable.not-retracted */
export const NOT_RETRACTED = "";

/** @hime5 watashi-mcp.retractable.retractable-columns */
export const retractableColumns = {
  retractedAt: text("retracted_at").notNull().default(NOT_RETRACTED),
  retractReason: text("retract_reason").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
};
