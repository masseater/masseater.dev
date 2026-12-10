import { Effect } from "effect";

import { getStats, rankSongs, rankVideos } from "#/catalog-views/index.server.ts";
import { HOME_LIMITS } from "#/catalog-views/index.ts";
import { served } from "#/read-catalog/served.server.ts";

import { ReadHome } from "./read-home.ts";

/** @hime5 med-db.read-home.server.home-data */
const homeData = Effect.all(
  {
    stats: getStats,
    videos: rankVideos(HOME_LIMITS.videos),
    songs: rankSongs(HOME_LIMITS.songs),
  },
  { concurrency: "unbounded" },
);

/**
 * @hime5 med-db.read-home.server.read-home-live
 * @stability experimental
 */
export const ReadHomeLive = ReadHome.toLayer(served(() => homeData));
