import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Effect, pipe } from "effect";
import type { Option } from "effect";

import type { ConversationObjects } from "#/conversation/index.server.ts";
import { chunkText } from "#/conversation/index.server.ts";
import { ownerUtterances } from "#/conversation/index.ts";
import type { Utterance } from "#/conversation/index.ts";
import type { Database } from "#/db/index.server.ts";
import type { ConversationChunk, StorageFailed } from "#/db/index.ts";
import { TRAIT_ORIGIN } from "#/db/index.ts";
import { cursorOf } from "#/trait/index.server.ts";
import {
  chunkPositionFrom,
  chunkPositionText,
  collect,
  settledBefore,
  GLOBAL,
} from "#/trait/index.ts";
import type { Collected, BatchSource } from "#/trait/index.ts";

import { chunksAfter } from "./trait-source-store.server.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 watashi-mcp.build-traits.trait-conversations.read-chunk */
type ReadChunk = Readonly<{ chunk: ConversationChunk; batch: readonly BatchSource[] }>;

const sameTurn = (left: Utterance, right: Utterance): boolean => left.uuid === right.uuid;

const turnSource =
  (sessionId: string) =>
  (turn: Arr.NonEmptyReadonlyArray<Utterance>): BatchSource => {
    const [first] = turn;
    return {
      source: {
        ref: `conversation:${sessionId}/${first.uuid}`,
        origin: "conversation",
        at: first.timestamp,
        scope: GLOBAL,
        text: pipe(
          turn,
          Arr.map((utterance) => utterance.text),
          Arr.join("\n\n"),
        ),
      },
      present: true,
    };
  };

const sourcesOf = (chunk: ConversationChunk, jsonl: string): readonly BatchSource[] =>
  Arr.match(ownerUtterances(jsonl), {
    onEmpty: () => [],
    onNonEmpty: (utterances) =>
      pipe(Arr.groupWith(utterances, sameTurn), Arr.map(turnSource(chunk.sessionId))),
  });

const readChunk = (
  chunk: ConversationChunk,
): Effect.Effect<ReadChunk, UpstreamFailed, ConversationObjects> =>
  chunkText(chunk).pipe(Effect.map((jsonl) => ({ chunk, batch: sourcesOf(chunk, jsonl) })));

const batchOfChunk = (item: ReadChunk): readonly BatchSource[] => item.batch;

const positionOfChunk = ({ chunk }: ReadChunk): Effect.Effect<string> =>
  chunkPositionText({
    at: chunk.at,
    sessionId: chunk.sessionId,
    file: chunk.file,
    start: chunk.start,
  });

/** @hime5 watashi-mcp.trait-conversations.server.collect-conversations */
export const collectConversations: Effect.Effect<
  Option.Option<Collected>,
  StorageFailed | UpstreamFailed,
  Database | ConversationObjects
> = Effect.gen(function* collectConversations() {
  const stored = yield* cursorOf(TRAIT_ORIGIN.conversation);
  const before = yield* settledBefore;
  const chunks = yield* chunksAfter({ position: chunkPositionFrom(stored), before });
  const items = yield* Effect.forEach(chunks, readChunk, { concurrency: 1 });
  return yield* collect({
    origin: TRAIT_ORIGIN.conversation,
    items,
    batchOf: batchOfChunk,
    positionOf: positionOfChunk,
  });
});
