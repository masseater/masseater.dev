import { Effect, Option } from "effect";

import { served } from "#/shared/read-catalog/lib/served.server.ts";
import type { ById } from "#/shared/read-catalog/lib/served.server.ts";
import { getSong } from "#/shared/song/index.server.ts";

import { ReadSong } from "./read-song.ts";

/** @hime5 med-db.read-song.server.read-song-live @stability experimental */
export const ReadSongLive = ReadSong.toLayer(
  served(({ id }: ById) => getSong(id).pipe(Effect.map(Option.getOrNull))),
);
