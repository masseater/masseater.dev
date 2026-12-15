import { Access, Query } from "@masseater.dev/plover";
import { Array as Arr, Effect, Random, Schema, pipe } from "effect";
import { Component } from "effect/ui";

import { PICKUP_SIZE, PickupJson } from "#/catalog-views/index.ts";
import type { Pickup } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @hime5 med-db.pickup-catalog.medley */
const MEDLEY = "medley";

/** @hime5 med-db.pickup-catalog.drawn */
const drawn: Effect.Effect<Pickup> = Effect.promise(() => import("virtual:med-db/videos")).pipe(
  Effect.map(({ data: videos }) =>
    pipe(
      videos,
      Arr.filter(({ kind }) => kind === MEDLEY),
    ),
  ),
  Effect.flatMap(Random.shuffle),
  Effect.map((medleys) => ({
    videos: pipe(
      Arr.take(medleys, PICKUP_SIZE),
      Arr.map(({ id, title, kind, thumbnailUrl, uploader, publishedAt }) => ({
        id,
        title,
        kind,
        thumbnailUrl,
        uploader,
        publishedAt,
      })),
    ),
  })),
);

/** @stability experimental */
export class PickupCatalog extends Query.Service<PickupCatalog>()({
  access: Access.public,
  args: { round: Schema.Int },
  success: PickupJson,
  staleTime: PUBLISHED,
}) {}

/**
 * @hime5 med-db.pickup-catalog.pickup-catalog-layer
 * @stability experimental
 */
export const pickupCatalogLayer = PickupCatalog.toLayer(Effect.succeed(() => drawn));

/** @stability experimental */
export const withPickup = Component.provide(pickupCatalogLayer);
