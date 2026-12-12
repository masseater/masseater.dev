import { ChunkQuery, FileQuery } from "@masseater.dev/watashi-protocol";
import type { ChunkParams } from "@masseater.dev/watashi-protocol";
import { Clock, Effect, Option, Schema, String as Str, pipe } from "effect";

import { BAD_REQUEST, CONFLICT, TOO_LARGE, json, storageFailed, withStatus } from "#/api/index.ts";
import type { Principal } from "#/auth/index.server.ts";
import {
  ConversationObjects,
  appendChunk,
  chunkAt,
  committedEnd,
} from "#/conversation/index.server.ts";
import type { FileKey } from "#/conversation/index.server.ts";
import { fileKeyOf, paramsOf } from "#/conversation/index.ts";
import type { Database, WriteFailure } from "#/db/index.server.ts";
import { nowIso, stored } from "#/db/index.server.ts";

import { UploadMetrics } from "./upload-metrics.server.ts";
import type { MetricsSink } from "./upload-metrics.server.ts";

/** @hime5 watashi-mcp.store-conversations.conversation-upload.upload-status */
type UploadStatus = "ok" | "conflict" | "error";

/** @hime5 watashi-mcp.store-conversations.conversation-upload.stored */
type Stored = Readonly<{ response: Response; status: UploadStatus }>;

/** @hime5 watashi-mcp.store-conversations.conversation-upload.upload */
type Upload = Readonly<{ params: ChunkParams; body: Uint8Array }>;

/** @hime5 watashi-mcp.store-conversations.conversation-upload.placed */
type Placed = Upload & Readonly<{ key: FileKey; objectKey: string }>;

/** @hime5 watashi-mcp.conversation-upload.server.max-body-bytes */
const MAX_BODY_BYTES = 16_777_216;

/** @hime5 watashi-mcp.conversation-upload.server.offset-width */
const OFFSET_WIDTH = 12;

/** @hime5 watashi-mcp.conversation-upload.server.first-byte */
const FIRST_BYTE = 0;

/** @hime5 watashi-mcp.conversation-upload.server.second-byte */
const SECOND_BYTE = 1;

/** @hime5 watashi-mcp.conversation-upload.server.gzip-first */
const GZIP_FIRST = 31;

/** @hime5 watashi-mcp.conversation-upload.server.gzip-second */
const GZIP_SECOND = 139;

const isGzip = (body: Uint8Array): boolean =>
  body[FIRST_BYTE] === GZIP_FIRST && body[SECOND_BYTE] === GZIP_SECOND;

const objectKeyOf = ({ key, params }: Pick<Placed, "key" | "params">): string =>
  `${key.kind}/${key.sessionId}/${key.file}/${pipe(String(params.start), Str.padStart(OFFSET_WIDTH, "0"))}-${String(params.end)}.jsonl.gz`;

const conflictAt = (key: FileKey): Effect.Effect<Stored, never, Database> =>
  committedEnd(key).pipe(
    Effect.map((expected) => ({
      response: withStatus(CONFLICT)({ expected }),
      status: "conflict" as const,
    })),
    Effect.orElseSucceed(() => ({ response: storageFailed(), status: "error" as const })),
  );

const discardLoser = ({
  key,
  params,
  objectKey,
}: Placed): Effect.Effect<void, never, Database | ConversationObjects> =>
  chunkAt({ ...key, start: params.start }).pipe(
    Effect.flatMap((winner) =>
      Option.match(
        pipe(
          winner,
          Option.filter((row) => row.objectKey === objectKey),
        ),
        {
          onSome: () => Effect.void,
          onNone: () =>
            ConversationObjects.pipe(
              Effect.flatMap((objects) => Effect.promise(() => objects.delete(objectKey))),
            ),
        },
      ),
    ),
    Effect.ignore,
  );

const afterAppendFailure =
  (key: FileKey) =>
  (failure: WriteFailure): Effect.Effect<Stored, never, Database> => {
    if (failure.duplicate) {
      return conflictAt(key);
    }
    return Effect.logError("conversation.append_failed", failure.message).pipe(
      Effect.as({ response: storageFailed(), status: "error" as const }),
    );
  };

const onAppendFailure =
  (placed: Placed) =>
  (failure: WriteFailure): Effect.Effect<Stored, never, Database | ConversationObjects> =>
    discardLoser(placed).pipe(Effect.andThen(afterAppendFailure(placed.key)(failure)));

const commit = Effect.fn("conversation.commit")(function* commit(placed: Placed) {
  const at = yield* nowIso;
  const { params } = placed;
  return yield* appendChunk({
    ...placed.key,
    start: params.start,
    end: params.end,
    redactions: params.redactions,
    storedBytes: placed.body.byteLength,
    objectKey: placed.objectKey,
    at,
    cwd: params.cwd,
    source: params.source,
    remoteSession: params.remoteSession,
  }).pipe(
    Effect.as({ response: json({ committed: params.end }), status: "ok" as const }),
    Effect.catch(onAppendFailure(placed)),
  );
});

const place = Effect.fn("conversation.place")(function* place(upload: Upload) {
  const key = fileKeyOf(upload.params);
  const committed = yield* committedEnd(key);
  if (upload.params.start !== committed) {
    return { response: withStatus(CONFLICT)({ expected: committed }), status: "conflict" as const };
  }
  const objectKey = objectKeyOf({ key, params: upload.params });
  const objects = yield* ConversationObjects;
  yield* stored(() =>
    objects.put(objectKey, upload.body, { httpMetadata: { contentType: "application/gzip" } }),
  );
  return yield* commit({ ...upload, key, objectKey });
});

const record =
  (upload: Upload, principal: Principal) =>
  (
    outcome: Readonly<{ status: UploadStatus; latencyMs: number }>,
  ): Effect.Effect<void, never, UploadMetrics> => {
    const metrics = {
      rawBytes: upload.params.end - upload.params.start,
      storedBytes: upload.body.byteLength,
      redactions: upload.params.redactions,
    };
    const point = {
      indexes: [outcome.status],
      blobs: [outcome.status, upload.params.source, principal.via],
      doubles: [metrics.rawBytes, metrics.storedBytes, metrics.redactions, outcome.latencyMs],
    };
    const written = (uploads: MetricsSink): Effect.Effect<void> =>
      Effect.sync(() => {
        uploads.writeDataPoint(point);
      });
    return UploadMetrics.pipe(
      Effect.flatMap(written),
      Effect.andThen(Effect.logInfo("conversation upload")),
      Effect.annotateLogs({
        event: "conversation_upload",
        via: principal.via,
        source: upload.params.source,
        ...outcome,
        ...metrics,
      }),
    );
  };

const accept = Effect.fn("conversation.accept")(function* accept(
  upload: Upload,
  principal: Principal,
) {
  const startedAt = yield* Clock.currentTimeMillis;
  const placement: Stored = yield* place(upload).pipe(
    Effect.tapError((failure) => Effect.logError("conversation.store_failed", failure)),
    Effect.orElseSucceed(() => ({ response: storageFailed(), status: "error" as const })),
  );
  const finishedAt = yield* Clock.currentTimeMillis;
  yield* record(upload, principal)({ status: placement.status, latencyMs: finishedAt - startedAt });
  return placement.response;
});

const rejectBody = (body: Uint8Array): Option.Option<Response> =>
  Option.orElse(
    Option.liftPredicate(
      withStatus(TOO_LARGE)({ error: "body too large" }),
      () => body.byteLength > MAX_BODY_BYTES,
    ),
    () =>
      Option.liftPredicate(
        withStatus(BAD_REQUEST)({ error: "body must be gzip" }),
        () => !isGzip(body),
      ),
  );

const decodeChunkQuery = (request: Request): Option.Option<ChunkParams> =>
  pipe(
    Schema.decodeUnknownOption(ChunkQuery)(paramsOf(request)),
    Option.filter((params) => params.end > params.start),
  );

export const upload = Effect.fn("conversation.upload")(function* upload(
  request: Request,
  principal: Principal,
) {
  const params = decodeChunkQuery(request);
  if (Option.isNone(params)) {
    return withStatus(BAD_REQUEST)({
      error: "kind・session・file・start・end・redactions・cwd・source・remoteSession を送る",
    });
  }
  const buffer = yield* Effect.promise(() => request.arrayBuffer());
  const body = new Uint8Array(buffer);
  return yield* Option.match(rejectBody(body), {
    onSome: Effect.succeed,
    onNone: () => accept({ params: params.value, body }, principal),
  });
});

export const offset = (request: Request): Effect.Effect<Response, never, Database> =>
  Option.match(Schema.decodeUnknownOption(FileQuery)(paramsOf(request)), {
    onNone: () => Effect.succeed(withStatus(BAD_REQUEST)({ error: "kind・session・file を送る" })),
    onSome: (params) =>
      committedEnd(fileKeyOf(params)).pipe(
        Effect.map((committed) => json({ committed })),
        Effect.orElseSucceed(storageFailed),
      ),
  });
