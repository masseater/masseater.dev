import { Command } from "@effect/ui";
import { Array as Arr, Effect, Layer, Schema, pipe } from "effect";
import { Base64 } from "effect/encoding";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";
import { SoundBankLoader } from "spessasynth_core";
import type { BasicSoundBank } from "spessasynth_core";

import { SongDataSchema } from "#/entities/song/index.ts";
import { renderInto } from "#/features/render-medley/api/render-into-store.ts";
import { DesignSchema } from "#/features/render-medley/model/design.ts";
import type { Songs } from "#/features/render-medley/model/sections.ts";
import { ChunkCache, RenderedAudio } from "#/shared/api/index.ts";

const SONGBOOK = "data.json";
const SOUND_FONT = "audio/medley-gm.sf2.txt";

const SongsSchema = Schema.Struct({ songs: Schema.Array(SongDataSchema) });

const keyed = ({ songs }: typeof SongsSchema.Type): Songs =>
  new Map(
    pipe(
      songs,
      Arr.map((song) => [song.key, song] as const),
    ),
  );

const fetchedSongs = (client: HttpClient.HttpClient): Effect.Effect<Songs, string> =>
  client
    .get(SONGBOOK)
    .pipe(
      Effect.flatMap(HttpClientResponse.schemaBodyJson(SongsSchema)),
      Effect.mapBoth({ onFailure: String, onSuccess: keyed }),
    );

const parsedBank = (text: string): Effect.Effect<BasicSoundBank, string> =>
  Effect.fromResult(Base64.decode(text)).pipe(
    Effect.mapError(String),
    Effect.flatMap((bytes) =>
      Effect.try({
        try: () => SoundBankLoader.fromArrayBuffer(new Uint8Array(bytes).buffer),
        catch: String,
      }),
    ),
  );

const fetchedBank = (client: HttpClient.HttpClient): Effect.Effect<BasicSoundBank, string> =>
  client.get(SOUND_FONT).pipe(
    Effect.flatMap((response) => response.text),
    Effect.mapError(String),
    Effect.flatMap(parsedBank),
  );

/** @stability experimental */
export class RenderMidi extends Command.Service<RenderMidi>()("render-medley/RenderMidi", {
  args: { key: Schema.String, design: DesignSchema },
  success: Schema.Struct({
    key: Schema.String,
    problems: Schema.Array(Schema.String),
    built: Schema.Int,
    reused: Schema.Int,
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
