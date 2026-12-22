import {
  CONVERSATIONS_PATH,
  ChunkQuery,
  Committed,
  Conflict,
  FileQuery,
} from "@masseater.dev/watashi-protocol";
import { Context, Effect, Match, Redacted, Schedule, Schema } from "effect";
import type { Duration } from "effect";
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

/**
 * @hime5 watashi.api.credential
 * @internal
 */
export type Credential =
  | Readonly<{ kind: "bearer"; token: Redacted.Redacted }>
  | Readonly<{ kind: "service"; id: string; secret: Redacted.Redacted }>;

/**
 * @hime5 watashi.api.target
 * @internal
 */
export type Target = Readonly<{ url: string; credential: Credential }>;

/** @hime5 watashi.api.retries */
const RETRIES = 3;

/** @hime5 watashi.api.conflict */
const CONFLICT = 409;

/**
 * @hime5 watashi.api.retry-delay
 * @internal
 */
export const RetryDelay = Context.Reference<Duration.Input>("watashi/RetryDelay", {
  defaultValue: () => "1 second",
});

const signed = (
  credential: Credential,
): ((request: HttpClientRequest.HttpClientRequest) => HttpClientRequest.HttpClientRequest) =>
  Match.value(credential).pipe(
    Match.discriminatorsExhaustive("kind")({
      bearer: ({ token }) => HttpClientRequest.bearerToken(Redacted.value(token)),
      service: ({ id, secret }) =>
        HttpClientRequest.setHeaders({
          "cf-access-client-id": id,
          "cf-access-client-secret": Redacted.value(secret),
        }),
    }),
  );

const watashiClient = (
  target: Target,
): Effect.Effect<HttpClient.HttpClient, never, HttpClient.HttpClient> =>
  Effect.gen(function* client() {
    const base = yield* HttpClient.HttpClient;
    const delay = yield* RetryDelay;
    return base.pipe(
      HttpClient.mapRequest(HttpClientRequest.prependUrl(target.url)),
      HttpClient.mapRequest(signed(target.credential)),
      HttpClient.retryTransient({
        retryOn: "errors-and-responses",
        schedule: Schedule.exponential(delay),
        times: RETRIES,
      }),
    );
  });

/** @internal */
export const asWatashi =
  (target: Target) =>
  <Value, Failure, Requirement>(
    effect: Effect.Effect<Value, Failure, Requirement>,
  ): Effect.Effect<Value, Failure, Requirement | HttpClient.HttpClient> =>
    Effect.provideServiceEffect(effect, HttpClient.HttpClient, watashiClient(target));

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
