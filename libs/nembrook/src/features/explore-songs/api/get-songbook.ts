import { Query } from "@effect/ui";
import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";

import { SongbookSchema } from "#/features/explore-songs/model/songbook.ts";
import type { Songbook } from "#/features/explore-songs/model/songbook.ts";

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
