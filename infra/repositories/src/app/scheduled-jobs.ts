import type { CloudflareOpContext } from "@distilled.cloud/cloudflare/accounts";
import { Effect } from "effect";

import { sweepIssuedTokens } from "#/features/issue-cloudflare-token/index.ts";
import { sweepAll } from "#/features/land-queued-pulls/index.ts";
import { QUEUE_CRON } from "#/shared/config/index.ts";

import type { CredentialBrokerEnv } from "./credential-broker-env.ts";
import { hourlyJobs } from "./hourly-jobs.ts";
import { queueMinter } from "./queue-minter.ts";

export type Scheduled = Readonly<{ cron: string; env: CredentialBrokerEnv }>;

/** @internal */
export const scheduledJobs = ({
  cron,
  env,
}: Scheduled): Effect.Effect<void, never, CloudflareOpContext> => {
  if (cron === QUEUE_CRON) {
    return sweepAll({ env, minter: queueMinter(env) });
  }
  return Effect.andThen(sweepIssuedTokens(env.ACCOUNT_ID), hourlyJobs(env));
};
