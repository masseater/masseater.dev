import { Array as Arr, Effect, Option, pipe } from "effect";

import { InvalidRecord, MemoryNotFound, MemoryRestricted } from "#/api/index.ts";
import type { StoreFailure } from "#/api/index.ts";
import type { Database, HistoryEntry } from "#/db/index.server.ts";
import { listHistory } from "#/db/index.server.ts";
import type { Memory } from "#/db/index.ts";
import { REVISION_ENTITY } from "#/db/index.ts";
import { timeOut } from "#/life-record/index.ts";
import type { TimeOut } from "#/life-record/index.ts";
import {
  findMemory,
  indexItem,
  memoryItem,
  OWNER_REACH,
  reachOf,
  reaches,
  searchMemories,
} from "#/memory/index.server.ts";
import type { IndexItem, MemoryItem, Reach } from "#/memory/index.server.ts";
import { DEFAULT_MEMORY_LIMIT, MEMORY_DETAIL } from "#/memory/index.ts";
import type { MemoryReadValue } from "#/memory/index.ts";

/** @hime5 watashi-mcp.manage-memory.memory-read.named */
type Named = Readonly<{ project: string; name: string }>;

/** @hime5 watashi-mcp.memory-read.server.history-limit */
const HISTORY_LIMIT = 100;

/** @hime5 watashi-mcp.memory-read.server.no-query */
const NO_QUERY = "";

/** @hime5 watashi-mcp.manage-memory.memory-read.memory-revision */
type MemoryRevision = Pick<HistoryEntry, "rev" | "op" | "actor" | "body"> &
  Readonly<{ at: TimeOut }>;

/** @hime5 watashi-mcp.manage-memory.memory-read.revision-history */
type RevisionHistory = Readonly<{ ref: string; revisions: readonly MemoryRevision[] }>;

/** @hime5 watashi-mcp.manage-memory.memory-read.retractable */
type Retractable = MemoryItem & Readonly<{ retracted?: Readonly<{ at: string; reason: string }> }>;

/** @hime5 watashi-mcp.manage-memory.memory-read.revised */
type Revised = Retractable & Readonly<{ revisions: readonly number[] }>;

type MemoryPage<Item> = Readonly<{ total: number; items: readonly Item[] }>;

/** @hime5 watashi-mcp.manage-memory.memory-read.memory-answer */
export type MemoryAnswer =
  | RevisionHistory
  | MemoryPage<Revised>
  | MemoryPage<IndexItem | MemoryItem>;

const revisionItem = (entry: HistoryEntry): MemoryRevision => ({
  rev: entry.rev,
  op: entry.op,
  actor: entry.actor,
  at: timeOut(entry.at),
  body: entry.body,
});

const withRetraction = (row: Memory): Effect.Effect<Retractable> => {
  if (row.retractedAt === "") {
    return memoryItem(row);
  }
  const retracted = { at: row.retractedAt, reason: row.retractReason };
  return memoryItem(row).pipe(Effect.map((item) => ({ ...item, retracted })));
};

const historyOf = (row: Memory): Effect.Effect<readonly HistoryEntry[], StoreFailure, Database> =>
  listHistory({ entity: REVISION_ENTITY.memory, id: row.id, limit: HISTORY_LIMIT });

const revisionsOf = (row: Memory): Effect.Effect<RevisionHistory, StoreFailure, Database> =>
  historyOf(row).pipe(
    Effect.map((entries) => ({
      ref: `memory:${row.id}`,
      revisions: pipe(entries, Arr.map(revisionItem)),
    })),
  );

const revisionNumbers = (row: Memory): Effect.Effect<readonly number[], StoreFailure, Database> =>
  historyOf(row).pipe(Effect.map(Arr.map((entry) => entry.rev)));

const withRevisions = Effect.fn(function* withRevisions(
  row: Memory,
): Effect.fn.Return<MemoryPage<Revised>, StoreFailure, Database> {
  const revisions = yield* revisionNumbers(row);
  const item = yield* withRetraction(row);
  return { total: 1, items: [{ ...item, revisions }] };
});

const shown =
  (input: MemoryReadValue) =>
  (row: Memory): Effect.Effect<MemoryAnswer, StoreFailure, Database> => {
    if (input.revisions === true) {
      return revisionsOf(row);
    }
    return withRevisions(row);
  };

const foundOrFail =
  (named: Named, reach: Reach) =>
  (row: Option.Option<Memory>): Effect.Effect<Memory, StoreFailure, Database> =>
    Effect.fromOption(row).pipe(
      Effect.mapError((): StoreFailure =>
        MemoryNotFound.make({ project: named.project, memoryName: named.name }),
      ),
      Effect.filterOrFail(reaches(reach), (): StoreFailure =>
        MemoryRestricted.make({ project: named.project, memoryName: named.name }),
      ),
    );

const readNamed =
  (input: MemoryReadValue, reach: Reach) =>
  (named: Named): Effect.Effect<MemoryAnswer, StoreFailure, Database> =>
    findMemory(named).pipe(Effect.flatMap(foundOrFail(named, reach)), Effect.flatMap(shown(input)));

const itemOf = (
  input: MemoryReadValue,
): ((row: Memory) => Effect.Effect<IndexItem | MemoryItem>) => {
  if (input.detail === MEMORY_DETAIL.index) {
    return indexItem;
  }
  return memoryItem;
};

const searchNamed = (
  input: MemoryReadValue,
  reach: Reach,
): Effect.Effect<MemoryPage<IndexItem | MemoryItem>, StoreFailure, Database> =>
  searchMemories({
    query: input.query ?? NO_QUERY,
    project: Option.fromUndefinedOr(input.project),
    kind: Option.fromUndefinedOr(input.kind),
    tag: Option.fromUndefinedOr(input.tag),
    reach,
    limit: input.limit ?? DEFAULT_MEMORY_LIMIT,
  }).pipe(
    Effect.flatMap(({ total, rows }) =>
      Effect.forEach(rows, itemOf(input), { concurrency: 1 }).pipe(
        Effect.map((items) => ({ total, items })),
      ),
    ),
  );

const projectFor =
  (name: string) =>
  (project: string): Option.Option<Named> =>
    Option.some({ project, name });

const namedOf = (input: MemoryReadValue): Effect.Effect<Option.Option<Named>, InvalidRecord> =>
  Option.match(Option.fromUndefinedOr(input.name), {
    onNone: () => Effect.succeedNone,
    onSome: (name) =>
      Effect.fromOption(Option.fromUndefinedOr(input.project)).pipe(
        Effect.mapBoth({
          onFailure: () => InvalidRecord.make({ message: "Pass project together with name." }),
          onSuccess: projectFor(name),
        }),
      ),
  });

const readWith =
  (reach: Reach) =>
  (input: MemoryReadValue): Effect.Effect<MemoryAnswer, StoreFailure, Database> => {
    const named = readNamed(input, reach);
    return namedOf(input).pipe(
      Effect.flatMap(Option.match({ onNone: () => searchNamed(input, reach), onSome: named })),
    );
  };

export const readMemory = (
  input: MemoryReadValue,
): Effect.Effect<MemoryAnswer, StoreFailure, Database> => readWith(reachOf(input.group))(input);

export const readMemoryAsOwner = readWith(OWNER_REACH);
