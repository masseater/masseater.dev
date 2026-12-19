import { Effect } from "effect";

import { ownerPolicy } from "#/grant-owner-access/index.ts";
import { aiGateway } from "#/provision-ai-gateway/index.ts";
import { logArchiveAlert } from "#/watch-log-archive/index.ts";

export const zoneResources = Effect.fn(function* zoneResources(appName: string) {
  yield* aiGateway;
  yield* logArchiveAlert(appName);
  yield* ownerPolicy(appName);
});
