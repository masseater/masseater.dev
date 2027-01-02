import { Workers } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Effect } from "effect";

import { accountAlerts } from "#/alert-owner/index.ts";
import { ownerPolicy } from "#/owner-policy.ts";
import { aiGateway, ocrDecideGateway } from "#/provision-ai-gateway/index.ts";

/** @hime5 cloudflare-account.zone.workers-subdomain */
const WORKERS_SUBDOMAIN = "masseater";

/** @internal */
export const zoneResources = Effect.fn(function* zoneResources(appName: string) {
  yield* aiGateway;
  yield* ocrDecideGateway;
  yield* accountAlerts(appName);
  yield* ownerPolicy(appName);
  yield* Workers.Subdomain("WorkersSubdomain", { subdomain: WORKERS_SUBDOMAIN }).pipe(
    adopt(true),
    RemovalPolicy.retain(),
  );
});
