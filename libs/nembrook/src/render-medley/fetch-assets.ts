import { Array as Arr, Effect, Schema, pipe } from "effect";
import { Base64 } from "effect/encoding";
import type { HttpClient } from "effect/http";
import { HttpClientResponse } from "effect/http";
import { SoundBankLoader } from "spessasynth_core";
import type { BasicSoundBank } from "spessasynth_core";

import type { Songs } from "#/render-medley/sections.ts";
import { SongDataSchema } from "#/song/index.ts";

/** @hime5 nembrook.fetch-assets.songbook */
const SONGBOOK = "data.json";

/** @hime5 nembrook.fetch-assets.sound-font */
const SOUND_FONT = "audio/medley-gm.sf2.txt";

/** @hime5 nembrook.render-medley.fetch-assets.songs-schema */
const SongsSchema = Schema.Struct({ songs: Schema.Array(SongDataSchema) });

const keyed = ({ songs }: typeof SongsSchema.Type): Songs =>
  new Map(
    pipe(
      songs,
      Arr.map((song) => [song.key, song] as const),
    ),
  );

/** @stability experimental */
export const fetchedSongs = (client: HttpClient.HttpClient): Effect.Effect<Songs, string> =>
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

/** @stability experimental */
export const fetchedBank = (client: HttpClient.HttpClient): Effect.Effect<BasicSoundBank, string> =>
  client.get(SOUND_FONT).pipe(
    Effect.flatMap((response) => response.text),
    Effect.mapError(String),
    Effect.flatMap(parsedBank),
  );
