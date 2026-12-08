import { Effect } from "effect";

import { spendLimits } from "#/cap-spend/index.ts";
import { ownerPolicy } from "#/grant-owner-access/index.ts";
import { aiGateway } from "#/provision-ai-gateway/index.ts";
import { logArchiveAlert } from "#/watch-log-archive/index.ts";

export { spendLimitProvider } from "#/cap-spend/index.ts";

export const zoneResources = Effect.fn("zoneResources")(function* zoneResources(appName: string) {
  yield* aiGateway;
  yield* spendLimits;
  yield* logArchiveAlert(appName);
  yield* ownerPolicy(appName);
});
