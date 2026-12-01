import { Array as Arr, Effect, Option, pipe } from "effect";

import { listSongs } from "#/entities/song/index.server.ts";
import { aliasesBy } from "#/features/read-catalog/lib/aliases.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import { fromCatalog } from "#/shared/db/index.server.ts";
import { songAlias } from "#/shared/db/index.ts";

import { ReadSongs } from "./read-songs.ts";

const songsWithAliases = Effect.all(
  [
    listSongs(Option.none()),
    fromCatalog((db) =>
      db.select({ owner: songAlias.songId, alias: songAlias.alias }).from(songAlias),
    ),
  ],
  { concurrency: "unbounded" },
).pipe(
  Effect.map(([songs, aliases]) => {
    const aliasesOf = aliasesBy(aliases);
    return pipe(
      songs,
      Arr.map((song) => Object.assign(song, { aliases: aliasesOf(song.id) })),
    );
  }),
);

/** @stability experimental */
export const ReadSongsLive = ReadSongs.toLayer(served(() => songsWithAliases));
