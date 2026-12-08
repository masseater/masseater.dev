import { Effect, Option } from "effect";

import { AppRoute } from "#/config/index.ts";
import type { AppRouteValue } from "#/config/index.ts";
import { entryOf, preloadBody } from "#/entry/index.ts";

/** @stability experimental */
export const preload = (route: AppRouteValue): Effect.Effect<void> =>
  Option.match(Option.liftPredicate(route, AppRoute.guards.Entry), {
    onNone: () => Effect.void,
    onSome: ({ params }) =>
      Option.match(entryOf(params), { onNone: () => Effect.void, onSome: preloadBody }),
  });
