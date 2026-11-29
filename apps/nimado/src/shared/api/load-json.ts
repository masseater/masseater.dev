import { Effect } from "effect";
import type { Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { BASE_PATH } from "#/shared/config/index.ts";

import { DataUnavailable } from "./data-unavailable.ts";

export const STALE_TIME = "10 minutes";

/** @stability experimental */
export const loadJson =
  <Value>(codec: Schema.Codec<Value, unknown>) =>
  (path: string): Effect.Effect<Value, DataUnavailable, HttpClient.HttpClient> =>
    HttpClient.get(`${BASE_PATH}/${path}`).pipe(
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(codec)),
      Effect.mapError(() => DataUnavailable.make({ path })),
      Effect.withSpan("nimado.data", { attributes: { path } }),
    );

/** @stability experimental */
export const withClient = <Args, Value>(
  load: (args: Args) => Effect.Effect<Value, DataUnavailable, HttpClient.HttpClient>,
): Effect.Effect<
  (args: Args) => Effect.Effect<Value, DataUnavailable>,
  never,
  HttpClient.HttpClient
> =>
  Effect.map(
    Effect.service(HttpClient.HttpClient),
    (client) => (args: Args) =>
      load(args).pipe(Effect.provideService(HttpClient.HttpClient, client)),
  );
