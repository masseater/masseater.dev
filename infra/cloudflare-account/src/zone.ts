import { ownerPolicy } from "@r_masseater/cloudflare-site/owner-access";
import { Effect } from "effect";

import { aiGateway } from "#/provision-ai-gateway/index.ts";
import { logArchiveAlert } from "#/watch-log-archive/index.ts";

/** @internal */
export const zoneResources = Effect.fn(function* zoneResources(appName: string) {
  yield* aiGateway;
  yield* logArchiveAlert(appName);
  yield* ownerPolicy(appName);
});
