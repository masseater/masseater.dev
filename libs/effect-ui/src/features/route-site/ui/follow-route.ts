import { Router } from "@effect/ui";
import type { Subscription } from "@effect/ui";

/**
 * A Model or props that hold the route shown.
 *
 * @stability experimental
 */
export type RouteState<Route> = Readonly<{ route: Route }>;

/**
 * The parts of a root component that keep its Model's route equal to the browser's route.
 *
 * @stability experimental
 */
export type FollowedRoute<Route, Msg> = Readonly<{
  init: (step: Readonly<{ props: RouteState<Route> }>) => RouteState<Route>;
  changed: <Next>(
    step: Readonly<{ set: (model: RouteState<Route>) => Next }>,
    message: RouteState<Route>,
  ) => Next;
  subscriptions: (
    current: Readonly<{ model: RouteState<Route> }>,
  ) => readonly Subscription.Subscription<Msg, Router.Router>[];
}>;

/**
 * Starts a root component on the route it was rendered for, and follows the browser's route
 * through `changed`.
 *
 * @stability experimental
 */
export const followRoute = <Routes extends Router.Routes, Msg>(
  routes: Routes,
  changed: (route: Routes["Type"]) => Msg,
): FollowedRoute<Routes["Type"], Msg> => ({
  init: ({ props }) => ({ route: props.route }),
  changed: (step, { route }) => step.set({ route }),
  subscriptions: ({ model }) => [Router.subscription(routes, model.route, changed)],
});
