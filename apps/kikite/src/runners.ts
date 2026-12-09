import { Effect, FiberHandle, FiberSet } from "effect";
import type { HttpClient } from "effect/http";
import type { AtomRegistry } from "effect/reactivity";

/** @hime5 kikite.runners.services */
type Services = AtomRegistry.AtomRegistry | HttpClient.HttpClient;

/**
 * @hime5 kikite.runners.runners
 * @internal
 */
export const runners = Effect.gen(function* runners() {
  return {
    asking: yield* FiberHandle.makeRuntime<Services>(),
    summarizing: yield* FiberHandle.makeRuntime<Services>(),
    researching: yield* FiberHandle.makeRuntime<Services>(),
    correcting: yield* FiberHandle.makeRuntime<Services>(),
    events: yield* FiberSet.makeRuntime<Services>(),
  };
});
