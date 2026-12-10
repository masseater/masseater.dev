import { songSummaries } from "#/catalog-views/index.ts";
import { fromCatalog } from "#/catalog/index.server.ts";
import { served } from "#/read-catalog/served.server.ts";

import { ReadSongs } from "./read-songs.ts";

/**
 * @hime5 med-db.read-songs.server.read-songs-live
 * @stability experimental
 */
export const ReadSongsLive = ReadSongs.toLayer(served(() => fromCatalog(songSummaries)));
