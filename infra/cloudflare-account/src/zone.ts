import { Workers } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Effect } from "effect";

import { ownerPolicy } from "#/owner-policy.ts";
import { aiGateway } from "#/provision-ai-gateway/index.ts";
import { logArchiveAlert } from "#/watch-log-archive/index.ts";

/** @hime5 cloudflare-account.zone.workers-subdomain */
const WORKERS_SUBDOMAIN = "masseater";

/** @internal */
export const zoneResources = Effect.fn(function* zoneResources(appName: string) {
  yield* aiGateway;
  yield* logArchiveAlert(appName);
  yield* ownerPolicy(appName);
  yield* Workers.Subdomain("WorkersSubdomain", { subdomain: WORKERS_SUBDOMAIN }).pipe(
    adopt(true),
    RemovalPolicy.retain(),
  );
});
