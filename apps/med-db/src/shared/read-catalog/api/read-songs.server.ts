import { songSummaries } from "#/shared/catalog-views/index.ts";
import { fromCatalog } from "#/shared/catalog/index.server.ts";
import { served } from "#/shared/read-catalog/lib/served.server.ts";

import { ReadSongs } from "./read-songs.ts";

/** @stability experimental */
export const ReadSongsLive = ReadSongs.toLayer(served(() => fromCatalog(songSummaries)));
