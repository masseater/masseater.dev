import { Effect } from "effect";

import { cloudflareReader, webAnalyticsReader, agentCredentials } from "#/api/index.ts";
import { demotionsNamespace } from "#/keep-demotions/index.ts";

import { logArchive } from "./log-archive.ts";

export const accountResources = Effect.fn("accountResources")(function* accountResources(
  appName: string,
) {
  yield* logArchive(appName);
  yield* demotionsNamespace();
  yield* webAnalyticsReader(appName);
  yield* cloudflareReader(appName);
  yield* agentCredentials(appName);
});
