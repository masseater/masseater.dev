import { Array as Arr, Effect, Random, Schema, pipe } from "effect";
import { Component, Query } from "effect/ui";

import { PICKUP_SIZE, PickupJson } from "#/shared/catalog-views/index.ts";
import type { Pickup } from "#/shared/catalog-views/index.ts";
import { PUBLISHED } from "#/shared/read-catalog/model/freshness.ts";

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
export class PickupCatalog extends Query.Service<PickupCatalog>()("med-db/PickupCatalog", {
  args: { round: Schema.Int },
  success: PickupJson,
  staleTime: PUBLISHED,
}) {
  public static readonly layer = this.toLayer(Effect.succeed(() => drawn));
}

/** @stability experimental */
export const withPickup = Component.provide(PickupCatalog.layer);
