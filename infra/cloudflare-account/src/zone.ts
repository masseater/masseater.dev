import { Effect } from "effect";

import { ownerPolicy } from "#/owner-policy.ts";
import { aiGateway } from "#/provision-ai-gateway/index.ts";
import { logArchiveAlert } from "#/watch-log-archive/index.ts";

/** @internal */
export const zoneResources = Effect.fn(function* zoneResources(appName: string) {
  yield* aiGateway;
  yield* logArchiveAlert(appName);
  yield* ownerPolicy(appName);
});
