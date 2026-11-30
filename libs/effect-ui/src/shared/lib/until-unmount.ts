import { Component } from "@effect/ui";
import { Effect } from "effect";
import type { Scope } from "effect";

/** @stability experimental */
export const untilUnmount = <Requirements>(
  start: Effect.Effect<() => void, never, Requirements>,
): Effect.Effect<typeof Component.noop, never, Exclude<Requirements, Scope.Scope>> =>
  Effect.acquireRelease(start, (stop) => Effect.sync(stop)).pipe(
    Effect.andThen(Effect.never),
    Effect.as(Component.noop),
    Effect.scoped,
  );
