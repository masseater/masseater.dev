import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";
import { Query } from "effect/ui";

import { SongbookSchema } from "#/explore-songs/songbook.ts";
import type { Songbook } from "#/explore-songs/songbook.ts";

/** @hime5 nembrook.get-songbook.file */
const FILE = "data.json";

/** @stability experimental */
export class GetSongbook extends Query.Service<GetSongbook>()("songbook/GetSongbook", {
  success: SongbookSchema,
  error: Schema.String,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 nembrook.get-songbook.get-songbook-layer
 * @stability experimental
 */
export const getSongbookLayer = GetSongbook.toLayer(
  Effect.gen(function* build() {
    const http = yield* HttpClient.HttpClient;
    const client = HttpClient.filterStatusOk(http);
    return (): Effect.Effect<Songbook, string> =>
      client
        .get(FILE)
        .pipe(
          Effect.flatMap(HttpClientResponse.schemaBodyJson(SongbookSchema)),
          Effect.mapError(String),
        );
  }),
);

/**
 * @hime5 nembrook.get-songbook.get-songbook-live
 * @stability experimental
 */
export const getSongbookLive = getSongbookLayer.pipe(Layer.provide(FetchHttpClient.layer));
