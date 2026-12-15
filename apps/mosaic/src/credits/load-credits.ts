import { Access, Query, withHttpClient } from "@masseater.dev/plover";
import { Tiles } from "@thumb-mosaic/mosaic";
import { Effect, Schema } from "effect";

import { FileUnavailable, loadAssignedTiles, loadVisit } from "#/mosaic/index.ts";

/** @hime5 mosaic.load-credits.most-tiles */
const MOST_TILES = 100_000;

/** @stability experimental */
export class LoadCredits extends Query.Service<LoadCredits>()({
  access: Access.public,
  args: { slug: Schema.String, seed: Schema.Int },
  success: Tiles,
  maxItems: MOST_TILES,
  error: FileUnavailable,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 mosaic.load-credits.load-credits-layer
 * @stability experimental
 */
export const loadCreditsLayer = LoadCredits.toLayer(
  withHttpClient((request: Readonly<{ slug: string; seed: number }>) =>
    loadVisit(request).pipe(
      Effect.flatMap(loadAssignedTiles),
      Effect.withSpan("credits.load", { attributes: request }),
    ),
  ),
);
