import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Effect, Option } from "effect";

import type { ConversationObjects } from "#/conversation/index.server.ts";
import type { Database } from "#/db/index.server.ts";
import { NOT_RETRACTED, TRAIT_STORE } from "#/db/index.ts";
import type { LifeRow, Memory, StorageFailed } from "#/db/index.ts";
import { cursorOf } from "#/trait/index.server.ts";
import { collect, rowPositionFrom, rowPositionText, settledBefore, GLOBAL } from "#/trait/index.ts";
import type { Collected, BatchSource } from "#/trait/index.ts";

import { collectConversations } from "./trait-conversations.server.ts";
import { lifeAfter, memoriesAfter } from "./trait-source-store.server.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

const memorySource = (row: Memory): readonly BatchSource[] => [
  {
    source: {
      ref: `memory:${row.id}`,
      origin: TRAIT_STORE.memory,
      at: row.updatedAt,
      scope: row.project,
      text: `[${row.project}] ${row.name}: ${row.description}\n\n${row.content}`,
    },
    present: row.retractedAt === NOT_RETRACTED,
  },
];

const lifeSource = (row: LifeRow): readonly BatchSource[] => [
  {
    source: {
      ref: `${row.record}:${row.id}`,
      origin: TRAIT_STORE.life,
      at: row.updatedAt,
      scope: GLOBAL,
      text: row.searchText,
    },
    present: row.retractedAt === NOT_RETRACTED,
  },
];

const positionOfRow = (row: Readonly<{ updatedAt: string; id: number }>): Effect.Effect<string> =>
  rowPositionText({ at: row.updatedAt, id: row.id });

/** @hime5 watashi-mcp.trait-sources.server.collect-memory */
const collectMemory: Effect.Effect<Option.Option<Collected>, StorageFailed, Database> = Effect.gen(
  function* collectMemory() {
    const stored = yield* cursorOf(TRAIT_STORE.memory);
    const before = yield* settledBefore;
    const rows = yield* memoriesAfter({ position: rowPositionFrom(stored), before });
    return yield* collect({
      origin: TRAIT_STORE.memory,
      items: rows,
      batchOf: memorySource,
      positionOf: positionOfRow,
    });
  },
);

/** @hime5 watashi-mcp.trait-sources.server.collect-life */
const collectLife: Effect.Effect<Option.Option<Collected>, StorageFailed, Database> = Effect.gen(
  function* collectLife() {
    const stored = yield* cursorOf(TRAIT_STORE.life);
    const before = yield* settledBefore;
    const rows = yield* lifeAfter({ position: rowPositionFrom(stored), before });
    return yield* collect({
      origin: TRAIT_STORE.life,
      items: rows,
      batchOf: lifeSource,
      positionOf: positionOfRow,
    });
  },
);

/** @hime5 watashi-mcp.trait-sources.server.collect-sources */
export const collectSources: Effect.Effect<
  Option.Option<Collected>,
  StorageFailed | UpstreamFailed,
  Database | ConversationObjects
> = Effect.gen(function* collectSources() {
  const fromMemory = yield* collectMemory;
  if (Option.isSome(fromMemory)) {
    return fromMemory;
  }
  const fromLife = yield* collectLife;
  if (Option.isSome(fromLife)) {
    return fromLife;
  }
  return yield* collectConversations;
});
