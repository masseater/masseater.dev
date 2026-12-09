import { Effect, Option } from "effect";

import { served } from "#/read-catalog/served.server.ts";
import type { ById } from "#/read-catalog/served.server.ts";
import { getSong } from "#/song/index.server.ts";

import { ReadSong } from "./read-song.ts";

/**
 * @hime5 med-db.read-song.server.read-song-live
 * @stability experimental
 */
export const ReadSongLive = ReadSong.toLayer(
  served(({ id }: ById) => getSong(id).pipe(Effect.map(Option.getOrNull))),
);
