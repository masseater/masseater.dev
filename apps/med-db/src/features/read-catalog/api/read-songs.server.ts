import { songSummaries } from "#/entities/catalog/index.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import { fromCatalog } from "#/shared/catalog/index.server.ts";

import { ReadSongs } from "./read-songs.ts";

/** @stability experimental */
export const ReadSongsLive = ReadSongs.toLayer(served(() => fromCatalog(songSummaries)));
