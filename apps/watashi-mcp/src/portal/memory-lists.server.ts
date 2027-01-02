import { startingPattern } from "@r_masseater/tarnivel/like";
import { and, count, desc, eq, like, max, ne } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { Array as Arr, Effect, Schema, pipe } from "effect";

import type { ToolFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import { memory } from "#/db/index.ts";
import type { StorageFailed } from "#/db/index.ts";
import { timeOut } from "#/life-record/index.ts";
import type { TimeOut } from "#/life-record/index.ts";
import { memoryItem } from "#/memory/index.server.ts";
import type { MemoryItem } from "#/memory/index.server.ts";

import { decoded } from "./portal-decode.ts";

/** @hime5 watashi-mcp.memory-lists.server.not-retracted */
const NOT_RETRACTED = "";

/** @hime5 watashi-mcp.memory-lists.server.no-view */
const NO_VIEW = "";

/** @hime5 watashi-mcp.memory-lists.server.view-limit */
const VIEW_LIMIT = 500;

/** @hime5 watashi-mcp.memory-lists.server.last-updated */
const lastUpdated = max(memory.updatedAt);

/** @hime5 watashi-mcp.portal.memory-lists.memory-views-input */
const MemoryViewsInput = Schema.Struct({
  prefix: Schema.String.check(Schema.isPattern(/^[a-z0-9-]+$/u)),
});

/** @hime5 watashi-mcp.portal.memory-lists.project-summary */
type ProjectSummary = Readonly<{ project: string; memos: number; updatedAt: TimeOut }>;

/** @hime5 watashi-mcp.portal.memory-lists.project-list */
type ProjectList = Readonly<{ projects: readonly ProjectSummary[] }>;

/** @hime5 watashi-mcp.portal.memory-lists.view-list */
type ViewList = Readonly<{ items: readonly MemoryItem[] }>;

/** @hime5 watashi-mcp.memory-lists.server.memory-projects */
export const memoryProjects: Effect.Effect<ProjectList, StorageFailed, Database> = query((db) =>
  db
    .select({ project: memory.project, memos: count(), updatedAt: lastUpdated })
    .from(memory)
    .where(eq(memory.retractedAt, NOT_RETRACTED))
    .groupBy(memory.project)
    .orderBy(desc(lastUpdated)),
).pipe(
  Effect.map((rows) => ({
    projects: pipe(
      rows,
      Arr.map(({ project, memos, updatedAt }) => ({
        project,
        memos,
        updatedAt: timeOut(updatedAt ?? ""),
      })),
    ),
  })),
);

const viewsUnder = (prefix: string): readonly SQL[] => [
  like(memory.searchKey, startingPattern(prefix)),
  ne(memory.view, NO_VIEW),
  eq(memory.retractedAt, NOT_RETRACTED),
];

const viewsOf = ({
  prefix,
}: typeof MemoryViewsInput.Type): Effect.Effect<ViewList, StorageFailed, Database> =>
  query((db) =>
    db
      .select()
      .from(memory)
      .where(and(...viewsUnder(prefix)))
      .orderBy(desc(memory.name))
      .limit(VIEW_LIMIT),
  ).pipe(
    Effect.flatMap((rows) => Effect.forEach(rows, memoryItem, { concurrency: 1 })),
    Effect.map((items) => ({ items })),
  );

export const memoryViews = (input: unknown): Effect.Effect<ViewList, ToolFailure, Database> =>
  decoded(MemoryViewsInput)(input).pipe(Effect.flatMap(viewsOf));
