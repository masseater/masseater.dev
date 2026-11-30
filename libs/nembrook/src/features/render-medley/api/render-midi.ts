import { Command } from "@effect/ui";
import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";

import { fetchedBank, fetchedSongs } from "#/features/render-medley/api/fetch-assets.ts";
import { renderInto } from "#/features/render-medley/api/render-into-store.ts";
import { DesignSchema } from "#/features/render-medley/model/design.ts";
import { RollSchema } from "#/features/render-medley/model/roll.ts";
import { ChunkCache, RenderedAudio } from "#/shared/api/index.ts";

/** @stability experimental */
export class RenderMidi extends Command.Service<RenderMidi>()("render-medley/RenderMidi", {
  args: { key: Schema.String, design: DesignSchema },
  success: Schema.Struct({
    key: Schema.String,
    problems: Schema.Array(Schema.String),
    built: Schema.Int,
    reused: Schema.Int,
    roll: Schema.Array(RollSchema),
  }),
  error: Schema.String,
  mode: "switch",
}) {
  public static readonly layer = this.toLayer(
    Effect.gen(function* build() {
      const http = yield* HttpClient.HttpClient;
      const client = HttpClient.filterStatusOk(http);
      const audio = yield* RenderedAudio;
      const chunks = yield* ChunkCache;
      const songs = yield* fetchedSongs(client).pipe(Effect.cached);
      const bank = yield* fetchedBank(client).pipe(Effect.cached);
      const render = renderInto({ audio, chunks });
      return ({ key, design }): ReturnType<typeof render> => render({ key, design, songs, bank });
    }),
  );

  public static readonly live = this.layer.pipe(Layer.provide(FetchHttpClient.layer));
}
