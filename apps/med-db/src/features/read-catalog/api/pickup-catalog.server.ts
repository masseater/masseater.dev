import { Effect } from "effect";

import { pickSongs, pickVideos } from "#/entities/catalog/index.server.ts";
import { PICKUP_SIZE } from "#/entities/catalog/index.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";

import { PickupCatalog } from "./pickup-catalog.ts";

const drawn = Effect.all(
  { videos: pickVideos(PICKUP_SIZE), songs: pickSongs(PICKUP_SIZE) },
  { concurrency: "unbounded" },
);

/**
 * Serves PickupCatalog from D1.
 *
 * @stability experimental
 */
export const PickupCatalogLive = PickupCatalog.toLayer(served(() => drawn));
