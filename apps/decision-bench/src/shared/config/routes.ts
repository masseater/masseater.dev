import { Route } from "@effect/ui";
import { Schema } from "effect";

/** @stability experimental */
export const AppRoute = Route.union({
  Leaderboard: Route.make("/"),
  NotFound: Route.make("/404"),
  Task: Route.make("/tasks/:task", { params: { task: Schema.String } }),
  Unknown: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;
