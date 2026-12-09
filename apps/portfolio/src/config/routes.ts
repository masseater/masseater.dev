import { Schema } from "effect";
import { Route } from "effect/ui";

/** @hime5 portfolio.config.routes.tag */
const Tag = Schema.optional(Schema.String);

/**
 * @hime5 portfolio.config.routes.app-route
 * @stability experimental
 */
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
  NotFound: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteValue = typeof AppRoute.Type;
