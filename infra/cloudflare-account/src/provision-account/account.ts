import { Effect } from "effect";

import { cloudflareReader, webAnalyticsReader } from "./account-readers.ts";
import { agentCredentials } from "./agent-credentials.ts";
import { logArchive } from "./log-archive.ts";

/** @internal */
export const accountResources = Effect.fn(function* accountResources(appName: string) {
  yield* logArchive(appName);
  yield* webAnalyticsReader(appName);
  yield* cloudflareReader(appName);
  yield* agentCredentials(appName);
});
