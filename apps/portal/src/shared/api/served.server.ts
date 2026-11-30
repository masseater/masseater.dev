import { Effect } from "effect";

import { Upstreams } from "./bindings.server.ts";
import type { PortalFailed } from "./portal-failed.ts";

export const served = <Args, Value>(
  read: (args: Args) => Effect.Effect<Value, PortalFailed, Upstreams>,
): Effect.Effect<(args: Args) => Effect.Effect<Value, PortalFailed>, never, Upstreams> =>
  Upstreams.pipe(
    Effect.map(
      (upstreams) =>
        (args: Args): Effect.Effect<Value, PortalFailed> =>
          read(args).pipe(
            Effect.tapError(({ errorTag }) =>
              Effect.logWarning("portal.upstream.failed").pipe(Effect.annotateLogs({ errorTag })),
            ),
            Effect.provideService(Upstreams, upstreams),
          ),
    ),
  );
