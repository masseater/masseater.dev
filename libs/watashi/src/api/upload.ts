import {
  CONVERSATIONS_PATH,
  ChunkQuery,
  Committed,
  Conflict,
  FileQuery,
} from "@masseater.dev/watashi-protocol";
import { Effect, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import type { JsonError } from "#/errors.ts";

import { okBody } from "./http-json.ts";

type ChunkParams = typeof ChunkQuery.Type;

type FileParams = typeof FileQuery.Type;

/**
 * @hime5 watashi.api.upload
 * @internal
 */
export type Upload =
  | Readonly<{ status: "ok"; committed: number }>
  | Readonly<{ status: "conflict"; expected: number }>;

/** @hime5 watashi.api.conflict */
const CONFLICT = 409;

/** @internal */
export const committedOffset = (
  key: FileParams,
): Effect.Effect<number, JsonError, HttpClient.HttpClient> =>
  Schema.encodeEffect(FileQuery)(key).pipe(
    Effect.map((urlParams) => HttpClientRequest.get(CONVERSATIONS_PATH, { urlParams })),
    Effect.flatMap(HttpClient.execute),
    Effect.flatMap(okBody({ schema: Committed, url: CONVERSATIONS_PATH })),
    Effect.map(({ committed }) => committed),
  );

const uploaded = (
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<Upload, JsonError> => {
  if (response.status === CONFLICT) {
    return HttpClientResponse.schemaBodyJson(Conflict)(response).pipe(
      Effect.map(({ expected }): Upload => ({ status: "conflict", expected })),
    );
  }
  return okBody({ schema: Committed, url: CONVERSATIONS_PATH })(response).pipe(
    Effect.map(({ committed }): Upload => ({ status: "ok", committed })),
  );
};

/** @internal */
export const uploadChunk = (
  upload: Readonly<{ params: ChunkParams; body: Uint8Array }>,
): Effect.Effect<Upload, JsonError, HttpClient.HttpClient> =>
  Schema.encodeEffect(ChunkQuery)(upload.params).pipe(
    Effect.map((urlParams) =>
      HttpClientRequest.put(CONVERSATIONS_PATH, { urlParams }).pipe(
        HttpClientRequest.bodyUint8Array(upload.body, "application/zstd"),
      ),
    ),
    Effect.flatMap(HttpClient.execute),
    Effect.flatMap(uploaded),
  );
