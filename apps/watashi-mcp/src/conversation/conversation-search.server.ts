import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Effect, Option, Order, String as Str, pipe } from "effect";

import { termsOf } from "#/db/index.server.ts";
import type { Database } from "#/db/index.server.ts";
import type { ConversationChunk, ConversationKind, StorageFailed } from "#/db/index.ts";

import type { ConversationObjects } from "./conversation-objects.server.ts";
import { chunkText } from "./conversation-read.server.ts";
import { chunksFrom, sessionsIn } from "./conversation-store.server.ts";
import { ownerUtterances } from "./owner-utterance.ts";
import type { Utterance } from "./owner-utterance.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 watashi-mcp.conversation.conversation-search.search-request */
export type SearchRequest = Readonly<{
  kind: ConversationKind;
  question: string;
  from: Option.Option<string>;
  to: Option.Option<string>;
}>;

/** @hime5 watashi-mcp.conversation.conversation-search.conversation-hit */
export type ConversationHit = Readonly<{
  sessionId: string;
  cursor: number;
  timestamp: string;
  text: string;
  score: number;
}>;

/** @hime5 watashi-mcp.conversation.conversation-search.search-result */
export type SearchResult = Readonly<{
  total: number;
  hits: readonly ConversationHit[];
  scannedSessions: number;
  limited: boolean;
}>;

/** @hime5 watashi-mcp.conversation-search.server.session-limit */
const SESSION_LIMIT = 30;

/** @hime5 watashi-mcp.conversation-search.server.chunks-per-session */
const CHUNKS_PER_SESSION = 64;

/** @hime5 watashi-mcp.conversation-search.server.session-concurrency */
const SESSION_CONCURRENCY = 2;

/** @hime5 watashi-mcp.conversation-search.server.chunk-concurrency */
const CHUNK_CONCURRENCY = 4;

/** @hime5 watashi-mcp.conversation-search.server.hit-limit */
const HIT_LIMIT = 20;

/** @hime5 watashi-mcp.conversation-search.server.snippet-length */
const SNIPPET_LENGTH = 300;

/** @hime5 watashi-mcp.conversation-search.server.first-cursor */
const FIRST_CURSOR = 0;

/** @hime5 watashi-mcp.conversation-search.server.first */
const FIRST = 0;

/** @hime5 watashi-mcp.conversation-search.server.nothing */
const NOTHING = 0;

/** @hime5 watashi-mcp.conversation-search.server.peek */
const PEEK = 1;

/** @hime5 watashi-mcp.conversation-search.server.day-length */
const DAY_LENGTH = 10;

const containing =
  (text: string) =>
  (term: string): boolean =>
    Str.includes(Str.toLowerCase(term))(Str.toLowerCase(text));

const scoreOf =
  (terms: readonly string[]) =>
  (text: string): number =>
    pipe(terms, Arr.filter(containing(text)), Arr.length);

const inRange =
  ({ from, to }: Pick<SearchRequest, "from" | "to">) =>
  ({ timestamp }: Utterance): boolean => {
    const day = Str.slice(FIRST, DAY_LENGTH)(timestamp);
    return (
      Option.match(from, { onNone: () => true, onSome: (start) => day >= start }) &&
      Option.match(to, { onNone: () => true, onSome: (end) => day <= end })
    );
  };

const hitOf =
  (sessionId: string, chunk: ConversationChunk, score: (text: string) => number) =>
  (utterance: Utterance): ConversationHit => ({
    sessionId,
    cursor: chunk.start,
    timestamp: utterance.timestamp,
    text: Str.slice(FIRST, SNIPPET_LENGTH)(utterance.text),
    score: score(utterance.text),
  });

const chunkHits =
  (request: SearchRequest, sessionId: string) =>
  (
    chunk: ConversationChunk,
  ): Effect.Effect<readonly ConversationHit[], UpstreamFailed, ConversationObjects> => {
    const score = scoreOf(termsOf(request.question));
    return chunkText(chunk).pipe(
      Effect.map((text) =>
        pipe(
          ownerUtterances(text),
          Arr.filter(inRange(request)),
          Arr.map(hitOf(sessionId, chunk, score)),
          Arr.filter((hit) => hit.score > NOTHING),
        ),
      ),
    );
  };

const sessionHits =
  (request: SearchRequest) =>
  (
    sessionId: string,
  ): Effect.Effect<
    readonly ConversationHit[],
    UpstreamFailed | StorageFailed,
    ConversationObjects | Database
  > =>
    chunksFrom({
      kind: request.kind,
      sessionId,
      file: sessionId,
      cursor: FIRST_CURSOR,
      limit: CHUNKS_PER_SESSION,
    }).pipe(
      Effect.flatMap((chunks) =>
        Effect.forEach(chunks, chunkHits(request, sessionId), { concurrency: CHUNK_CONCURRENCY }),
      ),
      Effect.map(Arr.flatten),
    );

const byRelevance = Order.combine(
  Order.flip(Order.mapInput(Order.Number, (hit: ConversationHit) => hit.score)),
  Order.flip(Order.mapInput(Order.String, (hit: ConversationHit) => hit.timestamp)),
);

export const searchConversations = (
  request: SearchRequest,
): Effect.Effect<SearchResult, UpstreamFailed | StorageFailed, ConversationObjects | Database> =>
  Effect.gen(function* searchOwnerUtterances() {
    const sessions = yield* sessionsIn({
      kind: request.kind,
      limit: SESSION_LIMIT + PEEK,
      from: request.from,
      to: request.to,
    });
    const scanned = pipe(sessions, Arr.take(SESSION_LIMIT));
    const found = yield* Effect.forEach(
      scanned,
      ({ sessionId }) => sessionHits(request)(sessionId),
      { concurrency: SESSION_CONCURRENCY },
    );
    const hits = Arr.sort(Arr.flatten(found), byRelevance);
    return {
      total: Arr.length(hits),
      hits: Arr.take(hits, HIT_LIMIT),
      scannedSessions: Arr.length(scanned),
      limited: Arr.length(sessions) > SESSION_LIMIT,
    };
  });
