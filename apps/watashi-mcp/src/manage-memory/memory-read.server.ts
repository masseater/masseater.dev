import { Array as Arr, Effect, Option, pipe } from "effect";

import { InvalidRecord, MemoryNotFound, MemoryRestricted } from "#/api/index.ts";
import type { StoreFailure } from "#/api/index.ts";
import type { Database, HistoryEntry } from "#/db/index.server.ts";
import { listHistory } from "#/db/index.server.ts";
import type { Memory } from "#/db/index.ts";
import { REVISION_ENTITY } from "#/db/index.ts";
import type { Body } from "#/life-record/index.ts";
import { timeOut } from "#/life-record/index.ts";
import {
  findMemory,
  indexItem,
  memoryItem,
  OWNER_REACH,
  reachOf,
  reaches,
  searchMemories,
} from "#/memory/index.server.ts";
import type { Reach } from "#/memory/index.server.ts";
import { DEFAULT_MEMORY_LIMIT } from "#/memory/index.ts";
import type { MemoryReadValue } from "#/memory/index.ts";

/** @hime5 watashi-mcp.manage-memory.memory-read.named */
type Named = Readonly<{ project: string; name: string }>;

/** @hime5 watashi-mcp.memory-read.server.history-limit */
const HISTORY_LIMIT = 100;

/** @hime5 watashi-mcp.memory-read.server.no-query */
const NO_QUERY = "";

const revisionItem = (entry: HistoryEntry): Body => ({
  rev: entry.rev,
  op: entry.op,
  actor: entry.actor,
  at: timeOut(entry.at),
  body: entry.body,
});

const withRetraction = (row: Memory): Body => {
  if (row.retractedAt === "") {
    return memoryItem(row);
  }
  return { ...memoryItem(row), retracted: { at: row.retractedAt, reason: row.retractReason } };
};

const historyOf = (row: Memory): Effect.Effect<readonly HistoryEntry[], StoreFailure, Database> =>
  listHistory({ entity: REVISION_ENTITY.memory, id: row.id, limit: HISTORY_LIMIT });

const revisionsOf = (row: Memory): Effect.Effect<Body, StoreFailure, Database> =>
  historyOf(row).pipe(
    Effect.map((entries) => ({
      ref: `memory:${row.id}`,
      revisions: pipe(entries, Arr.map(revisionItem)),
    })),
  );

const revisionNumbers = (row: Memory): Effect.Effect<readonly number[], StoreFailure, Database> =>
  historyOf(row).pipe(Effect.map(Arr.map((entry) => entry.rev)));

const withRevisions = (row: Memory): Effect.Effect<Body, StoreFailure, Database> =>
  revisionNumbers(row).pipe(
    Effect.map((revisions) => ({ total: 1, items: [{ ...withRetraction(row), revisions }] })),
  );

const shown =
  (input: MemoryReadValue) =>
  (row: Memory): Effect.Effect<Body, StoreFailure, Database> => {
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
  (named: Named): Effect.Effect<Body, StoreFailure, Database> =>
    findMemory(named).pipe(Effect.flatMap(foundOrFail(named, reach)), Effect.flatMap(shown(input)));

const itemOf = (input: MemoryReadValue): ((row: Memory) => Body) => {
  if (input.detail === "index") {
    return indexItem;
  }
  return memoryItem;
};

const searchNamed = (
  input: MemoryReadValue,
  reach: Reach,
): Effect.Effect<Body, StoreFailure, Database> =>
  searchMemories({
    query: input.query ?? NO_QUERY,
    project: Option.fromUndefinedOr(input.project),
    kind: Option.fromUndefinedOr(input.kind),
    tag: Option.fromUndefinedOr(input.tag),
    reach,
    limit: input.limit ?? DEFAULT_MEMORY_LIMIT,
  }).pipe(Effect.map(({ total, rows }) => ({ total, items: pipe(rows, Arr.map(itemOf(input))) })));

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
  (input: MemoryReadValue): Effect.Effect<Body, StoreFailure, Database> => {
    const named = readNamed(input, reach);
    return namedOf(input).pipe(
      Effect.flatMap(Option.match({ onNone: () => searchNamed(input, reach), onSome: named })),
    );
  };

export const readMemory = (input: MemoryReadValue): Effect.Effect<Body, StoreFailure, Database> =>
  readWith(reachOf(input.group))(input);

export const readMemoryAsOwner = readWith(OWNER_REACH);
