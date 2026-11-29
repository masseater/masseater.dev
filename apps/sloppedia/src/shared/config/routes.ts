import { Route } from "@effect/ui";
import { Schema } from "effect";

/** @stability experimental */
export const AppRoute = Route.union({
  Main: Route.make("/"),
  Categories: Route.make("/categories"),
  NotFound: Route.make("/404"),
  Article: Route.make("/:slug", { params: { slug: Schema.String } }),
  Unknown: Route.make("/*"),
});
