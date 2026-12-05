import { Effect } from "effect";

import { pickMedleys } from "#/entities/catalog/index.server.ts";
import { PICKUP_SIZE } from "#/entities/catalog/index.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";

import { PickupCatalog } from "./pickup-catalog.ts";

const drawn = pickMedleys(PICKUP_SIZE).pipe(Effect.map((videos) => ({ videos })));

/** @stability experimental */
export const PickupCatalogLive = PickupCatalog.toLayer(served(() => drawn));
