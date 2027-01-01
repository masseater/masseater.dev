import type { CloudflareOpContext } from "@distilled.cloud/cloudflare/accounts";
import { Effect } from "effect";

import { QUEUE_CRON } from "#/config/index.ts";
import { sweepIssuedTokens } from "#/issue-cloudflare-token/index.ts";
import { sweepAll } from "#/land-queued-pulls/index.ts";
import { resumeWaiting } from "#/run-claude-routine/index.ts";

import type { CredentialBrokerEnv } from "./credential-broker-env.ts";
import { hourlyJobs } from "./hourly-jobs.ts";
import { queueMinter } from "./queue-minter.ts";

/** @hime5 repositories.scheduled-jobs.scheduled */
export type Scheduled = Readonly<{ cron: string; env: CredentialBrokerEnv }>;

/** @internal */
export const scheduledJobs = ({
  cron,
  env,
}: Scheduled): Effect.Effect<void, never, CloudflareOpContext> => {
  if (cron === QUEUE_CRON) {
    return Effect.andThen(resumeWaiting(env), sweepAll({ env, minter: queueMinter(env) }));
  }
  return Effect.andThen(sweepIssuedTokens(env.ACCOUNT_ID), hourlyJobs(env));
};
