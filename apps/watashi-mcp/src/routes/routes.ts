import { Route } from "effect/ui";

/**
 * @hime5 watashi-mcp.routes.routes.app-route
 * @stability experimental
 */
export const AppRoute = Route.union({
  Home: Route.make("/"),
  NotFound: Route.make("/*"),
});
