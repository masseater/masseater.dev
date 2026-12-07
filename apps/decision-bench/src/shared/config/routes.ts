import { Schema } from "effect";
import { Route } from "effect/ui";

/** @stability experimental */
export const AppRoute = Route.union({
  Leaderboard: Route.make("/"),
  NotFound: Route.make("/404"),
  Task: Route.make("/tasks/:task", { params: { task: Schema.String } }),
  Unknown: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;
