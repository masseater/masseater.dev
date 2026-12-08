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
}) {
  public static readonly layer = this.toLayer(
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

  public static readonly live = this.layer.pipe(Layer.provide(FetchHttpClient.layer));
}
