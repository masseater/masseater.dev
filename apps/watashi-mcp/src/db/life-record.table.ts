import { searchKeyColumns } from "@masseater.dev/like-pattern/column";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { retractableColumns } from "./retractable.ts";

/** @hime5 watashi-mcp.life-record.table.read-records-by-name */
export const READ_RECORD = {
  lifeEvent: "life_event",
  mediaItem: "media_item",
  profileFact: "profile_fact",
  metricGoal: "metric_goal",
  ownerReflection: "owner_reflection",
  todo: "todo",
  eventKind: "event_kind",
  metricDefinition: "metric_definition",
  digest: "digest",
} as const;

export const LIFE_RECORD = {
  lifeEvent: READ_RECORD.lifeEvent,
  mediaItem: READ_RECORD.mediaItem,
  profileFact: READ_RECORD.profileFact,
  metricGoal: READ_RECORD.metricGoal,
  ownerReflection: READ_RECORD.ownerReflection,
  todo: READ_RECORD.todo,
  eventKind: READ_RECORD.eventKind,
  metricDefinition: READ_RECORD.metricDefinition,
} as const;

export const LIFE_RECORDS = [
  LIFE_RECORD.lifeEvent,
  LIFE_RECORD.mediaItem,
  LIFE_RECORD.profileFact,
  LIFE_RECORD.metricGoal,
  LIFE_RECORD.ownerReflection,
  LIFE_RECORD.todo,
  LIFE_RECORD.eventKind,
  LIFE_RECORD.metricDefinition,
] as const;

export const READ_RECORDS = [...LIFE_RECORDS, READ_RECORD.digest] as const;

/** @hime5 watashi-mcp.life-record.table.sources-by-name */
export const RECORD_SOURCE = {
  said: "said",
  provided: "provided",
  imported: "imported",
  definition: "definition",
} as const;

export const SOURCES = [
  RECORD_SOURCE.said,
  RECORD_SOURCE.provided,
  RECORD_SOURCE.imported,
  RECORD_SOURCE.definition,
] as const;

/** @hime5 watashi-mcp.life-record.table.life-record */
export const lifeRecord = sqliteTable(
  "life_record",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    record: text("record", { enum: LIFE_RECORDS }).notNull(),
    source: text("source", { enum: SOURCES }).notNull(),
    label: text("label").notNull().default(""),
    about: text("about").notNull().default(""),
    dayStart: text("day_start").notNull().default(""),
    dayEnd: text("day_end").notNull().default(""),
    body: text("body").notNull(),
    searchText: text("search_text").notNull().default(""),
    ...searchKeyColumns,
    ...retractableColumns,
  },
  (table) => [
    index("life_record_record_day_idx").on(table.record, table.dayEnd),
    index("life_record_record_label_idx").on(table.record, table.label),
  ],
);

export type LifeRow = typeof lifeRecord.$inferSelect;

export type LifeRecordName = LifeRow["record"];

export type Source = LifeRow["source"];
