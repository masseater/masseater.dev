import { Query } from "@effect/ui";
import { withHttpClient } from "@masseater.dev/effect-ui";
import { PublishedMosaic } from "@thumb-mosaic/mosaic";
import { Schema } from "effect";

import { loadVisit } from "#/entities/mosaic/model/visit.ts";

import { FileUnavailable } from "./file-unavailable.ts";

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
}) {
  public static readonly layer = this.toLayer(withHttpClient(loadVisit));
}
