import { Effect, Option, Schema } from "effect";
import { Query } from "effect/ui";

import { findLoadedBody, preloadBody } from "#/shared/entry/model/body.ts";
import type { Location } from "#/shared/entry/model/body.ts";
import { CategorySchema } from "#/shared/entry/model/category.ts";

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
