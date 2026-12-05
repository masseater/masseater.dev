import { Component, Query } from "@effect/ui";
import { Array as Arr, Effect, Random, Schema, pipe } from "effect";

import { PICKUP_SIZE, PickupJson } from "#/entities/catalog/index.ts";
import type { Pickup } from "#/entities/catalog/index.ts";
import { PUBLISHED } from "#/features/read-catalog/model/freshness.ts";

const MEDLEY = "medley";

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
