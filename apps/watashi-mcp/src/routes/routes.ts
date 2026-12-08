import { Route } from "effect/ui";

/** @stability experimental */
export const AppRoute = Route.union({
  Home: Route.make("/"),
  NotFound: Route.make("/*"),
});
