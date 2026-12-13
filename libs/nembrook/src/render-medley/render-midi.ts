import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";
import { Command } from "effect/ui";

import { ChunkCache, RenderedAudio } from "#/api/index.ts";
import { DesignSchema } from "#/render-medley/design.ts";
import { fetchedBank, fetchedSongs } from "#/render-medley/fetch-assets.ts";
import { renderInto } from "#/render-medley/render-into-store.ts";
import { RollSchema } from "#/render-medley/roll.ts";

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
}) {}

/**
 * @hime5 nembrook.render-midi.render-midi-layer
 * @stability experimental
 */
export const renderMidiLayer = RenderMidi.toLayer(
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

/**
 * @hime5 nembrook.render-midi.render-midi-live
 * @stability experimental
 */
export const renderMidiLive = renderMidiLayer.pipe(Layer.provide(FetchHttpClient.layer));
