import { Effect, Option, Schema } from "effect";
import { Query } from "effect/ui";

import { findLoadedBody, preloadBody } from "#/entry/body.ts";
import type { Location } from "#/entry/body.ts";
import { CategorySchema } from "#/entry/category.ts";

/** @stability experimental */
export class LoadBody extends Query.Service<LoadBody>()("portfolio/LoadBody", {
  args: { category: CategorySchema, slug: Schema.String },
  success: Schema.Boolean,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 portfolio.load-body.load-body-layer
 * @stability experimental
 */
export const loadBodyLayer = LoadBody.toLayer(
  Effect.succeed((location: Location) =>
    preloadBody(location).pipe(Effect.map(() => Option.isSome(findLoadedBody(location)))),
  ),
);
