import { Effect } from "effect";

import { cloudflareReader, webAnalyticsReader } from "#/shared/api/index.ts";

import { logArchive } from "./log-archive.ts";
import { ownerIdentity } from "./owner-identity.ts";

export const accountResources = Effect.fn("accountResources")(function* accountResources(
  appName: string,
) {
  yield* logArchive(appName);
  yield* webAnalyticsReader(appName);
  yield* cloudflareReader(appName);
  yield* ownerIdentity(appName);
});
