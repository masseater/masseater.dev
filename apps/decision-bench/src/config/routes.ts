import { Schema } from "effect";
import { Route } from "effect/ui";

/**
 * @hime5 decision-bench.routes.app-route
 * @stability experimental
 */
export const AppRoute = Route.union({
  Leaderboard: Route.make("/"),
  Task: Route.make("/tasks/:task", { params: { task: Schema.String } }),
  Unknown: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;
