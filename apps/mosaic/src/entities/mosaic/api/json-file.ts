import { Effect } from "effect";
import type { Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { BASE_PATH } from "#/shared/config/index.ts";

import { FileUnavailable } from "./file-unavailable.ts";

/** @stability experimental */
export const jsonFile =
  <Value>({ span, schema }: Readonly<{ span: string; schema: Schema.Codec<Value, unknown> }>) =>
  (path: string): Effect.Effect<Value, FileUnavailable, HttpClient.HttpClient> =>
    HttpClient.get(`${BASE_PATH}/${path}`).pipe(
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(schema)),
      Effect.mapError(() => FileUnavailable.make({ path })),
      Effect.withSpan(span, { attributes: { path } }),
    );
