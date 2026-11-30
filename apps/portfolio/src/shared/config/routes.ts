import { Route } from "@effect/ui";
import { Schema } from "effect";

const Tag = Schema.optional(Schema.String);

/** @stability experimental */
export const AppRoute = Route.union({
  Home: Route.make("/"),
  Projects: Route.make("/projects", { search: { tag: Tag } }),
  SeikinIndex: Route.make("/seikin-techniques"),
  SeikinTechnique: Route.make("/seikin-techniques/:slug", { params: { slug: Schema.String } }),
  Collection: Route.make("/:category", {
    params: { category: Schema.String },
    search: { tag: Tag },
  }),
  Entry: Route.make("/:category/:slug", {
    params: { category: Schema.String, slug: Schema.String },
  }),
  NotFound: Route.make("/404"),
});

/** @stability experimental */
export type AppRouteValue = typeof AppRoute.Type;
