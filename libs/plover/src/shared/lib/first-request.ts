import { Effect } from "effect";

/**
 * Builds the Worker's entrypoint from a module that is imported only when the first request
 * arrives. Cloudflare limits the startup of a Worker to one second of CPU, while a request may
 * use the CPU time the stack sets, so evaluating the app there keeps a large app deployable.
 *
 * @internal
 */
export const loadedOnFirstRequest = <A, E, R>(
  load: () => Promise<Effect.Effect<A, E, R>>,
): Effect.Effect<A, E, R> => Effect.flatten(Effect.promise(load));
