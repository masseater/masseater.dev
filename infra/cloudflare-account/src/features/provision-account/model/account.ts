import { Effect } from "effect";

import { cloudflareReader, webAnalyticsReader, workersAiCaller } from "#/shared/api/index.ts";

import { logArchive } from "./log-archive.ts";

export const accountResources = Effect.fn("accountResources")(function* accountResources(
  appName: string,
) {
  yield* logArchive(appName);
  yield* webAnalyticsReader(appName);
  yield* cloudflareReader(appName);
  yield* workersAiCaller(appName);
});
