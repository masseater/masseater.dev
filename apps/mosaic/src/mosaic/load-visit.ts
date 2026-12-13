import { withHttpClient } from "@masseater.dev/effect-ui";
import { PublishedMosaic } from "@thumb-mosaic/mosaic";
import { Schema } from "effect";
import { Query } from "effect/ui";

import { loadVisit } from "#/mosaic/visit.ts";

import { FileUnavailable } from "./file-unavailable.ts";

/** @hime5 mosaic.load-visit.visit-schema */
const VisitSchema = Schema.Struct({
  slug: Schema.String,
  seed: Schema.Int,
  choice: Schema.Array(Schema.Int),
  mosaic: PublishedMosaic,
});

/** @stability experimental */
export class LoadVisit extends Query.Service<LoadVisit>()("mosaic/LoadVisit", {
  args: { slug: Schema.String, seed: Schema.Int },
  success: VisitSchema,
  error: FileUnavailable,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 mosaic.load-visit.load-visit-layer
 * @stability experimental
 */
export const loadVisitLayer = LoadVisit.toLayer(withHttpClient(loadVisit));
