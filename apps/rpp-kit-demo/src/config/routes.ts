import { Route } from "effect/ui";

/**
 * @hime5 rpp-kit-demo.routes.app-route
 * @stability experimental
 */
export const AppRoute = Route.union({
  Demo: Route.make("/"),
  Unknown: Route.make("/*"),
});
