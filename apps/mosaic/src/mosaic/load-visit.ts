import { Access, Query, withHttpClient } from "@masseater.dev/plover";
import { PublishedMosaic } from "@thumb-mosaic/mosaic";
import { Schema } from "effect";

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
export class LoadVisit extends Query.Service<LoadVisit>()({
  access: Access.public,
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
