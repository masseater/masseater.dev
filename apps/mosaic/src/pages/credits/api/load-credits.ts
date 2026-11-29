import { Query } from "@effect/ui";
import { withHttpClient } from "@masseater.dev/effect-ui";
import { Tiles } from "@thumb-mosaic/mosaic";
import { Effect, Schema } from "effect";

import { FileUnavailable, loadAssignedTiles, loadVisit } from "#/entities/mosaic/index.ts";

/** @stability experimental */
export class LoadCredits extends Query.Service<LoadCredits>()("mosaic/LoadCredits", {
  args: { slug: Schema.String, seed: Schema.Int },
  success: Tiles,
  error: FileUnavailable,
  staleTime: "Infinity",
}) {
  public static readonly layer = this.toLayer(
    withHttpClient((request: Readonly<{ slug: string; seed: number }>) =>
      loadVisit(request).pipe(
        Effect.flatMap(loadAssignedTiles),
        Effect.withSpan("credits.load", { attributes: request }),
      ),
    ),
  );
}
