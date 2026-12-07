import { Effect, Option } from "effect";

import { entryOf, preloadBody } from "#/entities/entry/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteValue } from "#/shared/config/index.ts";

/** @stability experimental */
export const preload = (route: AppRouteValue): Effect.Effect<void> =>
  Option.match(Option.liftPredicate(route, AppRoute.guards.Entry), {
    onNone: () => Effect.void,
    onSome: ({ params }) =>
      Option.match(entryOf(params), { onNone: () => Effect.void, onSome: preloadBody }),
  });
