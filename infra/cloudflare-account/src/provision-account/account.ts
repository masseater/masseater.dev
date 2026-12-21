import {
  cloudflareReader,
  webAnalyticsReader,
  agentCredentials,
} from "@r_masseater/cloudflare-site/japan-bucket";
import { Effect } from "effect";

import { logArchive } from "./log-archive.ts";

/** @internal */
export const accountResources = Effect.fn(function* accountResources(appName: string) {
  yield* logArchive(appName);
  yield* webAnalyticsReader(appName);
  yield* cloudflareReader(appName);
  yield* agentCredentials(appName);
});
