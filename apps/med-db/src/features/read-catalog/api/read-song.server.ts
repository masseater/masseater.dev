import { Effect, Option } from "effect";

import { getSong } from "#/entities/song/index.server.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import type { ById } from "#/features/read-catalog/lib/served.server.ts";

import { ReadSong } from "./read-song.ts";

/** @stability experimental */
export const ReadSongLive = ReadSong.toLayer(
  served(({ id }: ById) => getSong(id).pipe(Effect.map(Option.getOrNull))),
);
