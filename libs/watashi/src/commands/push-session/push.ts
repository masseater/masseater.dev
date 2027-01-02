import type {
  ChunkQuery,
  CONVERSATION_KINDS,
  CONVERSATION_SOURCES,
  FileQuery,
} from "@masseater.dev/watashi-protocol";
import { Effect, Option } from "effect";
import type { FileSystem, Path, PlatformError } from "effect";
import type { HttpClient } from "effect/http";

import { committedOffset, uploadChunk } from "#/api/index.ts";
import type { Upload } from "#/api/index.ts";
import { WatashiFailed, REASON } from "#/errors.ts";
import type { JsonError } from "#/errors.ts";

import type { Detector } from "./detector.ts";
import { maskWith } from "./mask.ts";
import { saveOffset, savedOffset } from "./offsets.ts";
import type { OffsetError } from "./offsets.ts";
import { MAX_CHUNK_BYTES, readChunk } from "./transcript.ts";
import type { Chunk } from "./transcript.ts";
import { zstd } from "./zstd.ts";

type ChunkParams = typeof ChunkQuery.Type;
type ConversationKind = (typeof CONVERSATION_KINDS)[number];
type ConversationSource = (typeof CONVERSATION_SOURCES)[number];
type FileParams = typeof FileQuery.Type;

/**
 * @hime5 watashi.push.push-target
 * @internal
 */
export type PushTarget = Readonly<{
  kind: ConversationKind;
  session: string;
  file: string;
  path: string;
  cwd: string;
  source: ConversationSource;
  remoteSession: string;
}>;

/** @hime5 watashi.push.push */
type Push = Readonly<{ target: PushTarget; detect: Detector; home: string; maxChunkBytes: number }>;

/**
 * @hime5 watashi.push.push-result
 * @internal
 */
export type PushResult = Readonly<{
  chunks: number;
  bytes: number;
  redactions: number;
  committed: number;
}>;

/**
 * @hime5 watashi.push.push-error
 * @internal
 */
export type PushError = JsonError | WatashiFailed | PlatformError.PlatformError | OffsetError;

/**
 * @hime5 watashi.push.push-services
 * @internal
 */
export type PushServices = FileSystem.FileSystem | Path.Path | HttpClient.HttpClient;

/** @hime5 watashi.push.progress */
type Progress = PushResult & Readonly<{ conflicts: number }>;

/** @hime5 watashi.push.max-conflicts */
const MAX_CONFLICTS = 3;

/** @hime5 watashi.push.no-progress */
const NO_PROGRESS = 0;

/** @hime5 watashi.push.chunk-step */
const CHUNK_STEP = 1;

/** @hime5 watashi.push.conflict-step */
const CONFLICT_STEP = 1;

const keyOf = ({ kind, session, file }: PushTarget): FileParams => ({ kind, session, file });

const startOffset = (push: Push): Effect.Effect<number, PushError, PushServices> => {
  const key = keyOf(push.target);
  return savedOffset({ home: push.home, key }).pipe(
    Effect.flatMap(Option.match({ onSome: Effect.succeed, onNone: () => committedOffset(key) })),
  );
};

const paramsOf = (
  target: PushTarget,
  range: Readonly<{ start: number; end: number; redactions: number }>,
): ChunkParams => ({
  ...keyOf(target),
  ...range,
  cwd: target.cwd,
  source: target.source,
  remoteSession: target.remoteSession,
});

const conflicted = (
  push: Push,
  progress: Progress,
  expected: number,
): Effect.Effect<Progress, PushError, PushServices> => {
  if (progress.conflicts >= MAX_CONFLICTS) {
    return Effect.fail(
      WatashiFailed.make({
        reason: REASON.conflicts,
        message: `送った位置が合わないまま ${push.target.file} を送れなかった`,
      }),
    );
  }
  return saveOffset({ home: push.home, key: keyOf(push.target), offset: expected }).pipe(
    Effect.as({ ...progress, committed: expected, conflicts: progress.conflicts + CONFLICT_STEP }),
  );
};

const sendChunk = Effect.fn(function* sendChunk(
  push: Push,
  chunk: Chunk,
): Effect.fn.Return<Readonly<{ upload: Upload; redactions: number }>, PushError, PushServices> {
  const masked = yield* maskWith(push.detect)(chunk.text);
  const body = yield* zstd(masked.text);
  const range = { start: chunk.start, end: chunk.end, redactions: masked.redactions };
  const upload = yield* uploadChunk({ params: paramsOf(push.target, range), body });
  return { upload, redactions: masked.redactions };
});

const advance = Effect.fn(function* advance(
  push: Push,
  progress: Progress,
  chunk: Chunk,
): Effect.fn.Return<Progress, PushError, PushServices> {
  const { upload, redactions } = yield* sendChunk(push, chunk);
  if (upload.status === "conflict") {
    return yield* conflicted(push, progress, upload.expected);
  }
  yield* saveOffset({ home: push.home, key: keyOf(push.target), offset: upload.committed });
  return {
    chunks: progress.chunks + CHUNK_STEP,
    bytes: progress.bytes + chunk.end - chunk.start,
    redactions: progress.redactions + redactions,
    committed: upload.committed,
    conflicts: progress.conflicts,
  };
});

const step = (
  push: Push,
  progress: Progress,
): Effect.Effect<Option.Option<Progress>, PushError, PushServices> =>
  readChunk({
    path: push.target.path,
    start: progress.committed,
    maxBytes: push.maxChunkBytes,
  }).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeedNone,
        onSome: (chunk) => Effect.asSome(advance(push, progress, chunk)),
      }),
    ),
  );

const loop = (push: Push, progress: Progress): Effect.Effect<Progress, PushError, PushServices> =>
  step(push, progress).pipe(
    Effect.flatMap(
      Option.match({ onNone: () => Effect.succeed(progress), onSome: (next) => loop(push, next) }),
    ),
  );

/** @internal */
export const pushFile = (
  push: Readonly<{ target: PushTarget; detect: Detector; home: string; maxChunkBytes?: number }>,
): Effect.Effect<PushResult, PushError, PushServices> => {
  const resolved: Push = { ...push, maxChunkBytes: push.maxChunkBytes ?? MAX_CHUNK_BYTES };
  return startOffset(resolved).pipe(
    Effect.flatMap((committed) =>
      loop(resolved, {
        chunks: NO_PROGRESS,
        bytes: NO_PROGRESS,
        redactions: NO_PROGRESS,
        committed,
        conflicts: NO_PROGRESS,
      }),
    ),
    Effect.map(({ chunks, bytes, redactions, committed }) => ({
      chunks,
      bytes,
      redactions,
      committed,
    })),
  );
};
