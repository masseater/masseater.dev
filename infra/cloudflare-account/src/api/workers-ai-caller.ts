import { ApiToken, CloudflareEnvironment, R2 } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { Effect } from "effect";

import { BucketObject } from "./bucket-object.ts";

export const AGENT_CREDENTIALS_NAME = "agent-credentials";
export const WORKERS_AI_TOKEN_KEY = "workers-ai-token";

export const workersAiCaller = Effect.fn("workersAiCaller")(function* workersAiCaller(
  appName: string,
) {
  const { accountId } = yield* yield* CloudflareEnvironment;
  const token = yield* ApiToken.AccountApiToken("WorkersAiCaller", {
    name: `${appName}-workers-ai-caller`,
    accountId,
    policies: [
      {
        effect: "allow",
        permissionGroups: ["Workers AI Read", "Workers AI Write", "AI Gateway Run"],
        resources: { [`com.cloudflare.api.account.${accountId}`]: "*" },
      },
    ],
  });
  const credentials = yield* R2.Bucket("AgentCredentials", {
    name: `${appName}-${AGENT_CREDENTIALS_NAME}`,
  }).pipe(RemovalPolicy.protect());
  return yield* BucketObject("WorkersAiToken", {
    bucketName: credentials.bucketName,
    key: WORKERS_AI_TOKEN_KEY,
    value: token.value,
  });
});
