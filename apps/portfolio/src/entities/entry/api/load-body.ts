import { Query } from "@effect/ui";
import { Effect, Option, Schema } from "effect";

import { findLoadedBody, preloadBody } from "#/entities/entry/model/body.ts";
import type { Location } from "#/entities/entry/model/body.ts";
import { CategorySchema } from "#/entities/entry/model/category.ts";

/** @stability experimental */
export class LoadBody extends Query.Service<LoadBody>()("portfolio/LoadBody", {
  args: { category: CategorySchema, slug: Schema.String },
  success: Schema.Boolean,
  staleTime: "Infinity",
}) {
  public static readonly layer = this.toLayer(
    Effect.succeed((location: Location) =>
      preloadBody(location).pipe(Effect.map(() => Option.isSome(findLoadedBody(location)))),
    ),
  );
}
