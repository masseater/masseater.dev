import { Route } from "@effect/ui";
import { Schema } from "effect";

/** @stability experimental */
export const AppRoute = Route.union({
  List: Route.make("/"),
  NotFound: Route.make("/404"),
  Song: Route.make("/:slug", { params: { slug: Schema.String } }),
  Unknown: Route.make("/*"),
});
