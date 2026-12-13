import { withHttpClient } from "@masseater.dev/effect-ui";
import { Tiles } from "@thumb-mosaic/mosaic";
import { Effect, Schema } from "effect";
import { Query } from "effect/ui";

import { FileUnavailable, loadAssignedTiles, loadVisit } from "#/mosaic/index.ts";

/** @stability experimental */
export class LoadCredits extends Query.Service<LoadCredits>()("mosaic/LoadCredits", {
  args: { slug: Schema.String, seed: Schema.Int },
  success: Tiles,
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
