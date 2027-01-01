import { Access, ApiToken, CloudflareEnvironment, R2 } from "@alchemy.run/cloudflare";
import {
  mcpAccessClientIdKey,
  mcpAccessClientSecretKey,
} from "@masseater.dev/exposure-protocol/service-token";
import { japanBucket } from "@r_masseater/cloudflare-site/japan-bucket";
import { RemovalPolicy } from "alchemy";
import { map, mapEffect } from "alchemy/Output";
import type { Output } from "alchemy/Output";
import { Effect, Option, Redacted } from "effect";

import { BucketObject } from "./bucket-object.ts";

/** @hime5 cloudflare-account.agent-credentials.bucket-before-japan */
const BUCKET_BEFORE_JAPAN = "masseater-dev-agent-credentials";

/** @hime5 cloudflare-account.agent-credentials.workers-ai-token-key */
const WORKERS_AI_TOKEN_KEY = "workers-ai-token";

/** @hime5 cloudflare-account.agent-credentials.workers-ai-permission-groups */
const WORKERS_AI_PERMISSION_GROUPS: ApiToken.PermissionGroupName[] = [
  "Workers AI Read",
  "Workers AI Write",
  "AI Gateway Run",
];

/** @hime5 cloudflare-account.agent-credentials.observability-permission-groups */
const OBSERVABILITY_PERMISSION_GROUPS: ApiToken.PermissionGroupName[] = [
  "Workers R2 Storage Read",
  "Workers Observability Read",
  "Workers Scripts Read",
  "Account Analytics Read",
];

/** @hime5 cloudflare-account.agent-credentials.prod */
const PROD = "prod";

const issued = (secret: Redacted.Redacted | undefined): Effect.Effect<Redacted.Redacted> =>
  Effect.fromOption(Option.fromNullishOr(secret)).pipe(Effect.orDie);

const mcpServiceToken = Effect.fn(function* mcpServiceToken(bucketName: Output<string>) {
  const token = yield* Access.ServiceToken.ref("McpServiceToken", {
    stack: "mcp-portal",
    stage: PROD,
  });
  yield* BucketObject("McpAccessClientId", {
    bucketName,
    key: mcpAccessClientIdKey(),
    value: token.clientId.pipe(map((clientId) => Redacted.make(clientId))),
  });
  yield* BucketObject("McpAccessClientSecret", {
    bucketName,
    key: mcpAccessClientSecretKey(),
    value: token.clientSecret.pipe(mapEffect(issued)),
  });
});

export const agentCredentials = Effect.fn(function* agentCredentials(appName: string) {
  const { accountId } = yield* yield* CloudflareEnvironment;
  const credentials = yield* japanBucket("AgentCredentials", {
    name: BUCKET_BEFORE_JAPAN,
    lifecycleRules: Option.none(),
  });
  yield* R2.Bucket("AgentCredentials", { name: BUCKET_BEFORE_JAPAN }).pipe(RemovalPolicy.retain());
  const token = yield* ApiToken.AccountApiToken("WorkersAiCaller", {
    name: `${appName}-workers-ai-caller`,
    accountId,
    policies: [
      {
        effect: "allow",
        permissionGroups: WORKERS_AI_PERMISSION_GROUPS,
        resources: { [`com.cloudflare.api.account.${accountId}`]: "*" },
      },
      {
        effect: "allow",
        permissionGroups: OBSERVABILITY_PERMISSION_GROUPS,
        resources: { [`com.cloudflare.api.account.${accountId}`]: "*" },
      },
    ],
  });
  yield* BucketObject("WorkersAiToken", {
    bucketName: credentials.bucketName,
    key: WORKERS_AI_TOKEN_KEY,
    value: token.value,
  });
  yield* mcpServiceToken(credentials.bucketName);
});
