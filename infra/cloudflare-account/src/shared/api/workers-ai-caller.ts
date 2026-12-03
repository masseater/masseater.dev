import { ApiToken, CloudflareEnvironment, KV } from "@alchemy.run/cloudflare";
import { Effect } from "effect";

import { KvValue } from "./kv-value.ts";

export const AGENT_CREDENTIALS_TITLE = "agent-credentials";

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
  const credentials = yield* KV.Namespace("AgentCredentials", {
    title: `${appName}-${AGENT_CREDENTIALS_TITLE}`,
  });
  return yield* KvValue("WorkersAiToken", {
    namespaceId: credentials.namespaceId,
    key: WORKERS_AI_TOKEN_KEY,
    value: token.value,
  });
});
