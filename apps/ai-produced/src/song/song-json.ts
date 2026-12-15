import type { Song as FumxSong } from "@r_masseater/fumx";
import { SongSchema } from "@r_masseater/fumx";
import { Schema } from "effect";
import type { Effect } from "effect";

/** @hime5 ai-produced.song-json.decode-song */
const decode = Schema.decodeEffect(Schema.fromJsonString(SongSchema));

export const decodeSong = (text: string): Effect.Effect<FumxSong, Schema.SchemaError> =>
  decode(text);
