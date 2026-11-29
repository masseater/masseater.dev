import { Route } from "@effect/ui";

/** @stability experimental */
export const AppRoute = Route.union({
  Demo: Route.make("/"),
  NotFound: Route.make("/404"),
  Unknown: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;
