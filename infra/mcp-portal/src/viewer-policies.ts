import { Access, SecretsStore } from "@alchemy.run/cloudflare";
import { MCP_SERVICE_TOKEN_POLICY } from "@masseater.dev/exposure-protocol/service-token";
import { OWNER_POLICY_STACK } from "@masseater.dev/owner-stack";
import { map, mapEffect } from "alchemy/Output";
import { Effect, Option, Redacted } from "effect";

import { PREFIX } from "./app-name.ts";

/** @hime5 mcp-portal.viewer-policies.credential-broker-stack */
const CREDENTIAL_BROKER_STACK = {
  stack: "masseater-dev-credential-broker",
  stage: "prod",
} as const;

const issued = (secret: Redacted.Redacted | undefined): Effect.Effect<Redacted.Redacted> =>
  Effect.fromOption(Option.fromNullishOr(secret)).pipe(Effect.orDie);

/** @hime5 mcp-portal.viewer-policies.service-token-policy */
const serviceTokenPolicy = Effect.gen(function* serviceTokenPolicy() {
  const token = yield* Access.ServiceToken("McpServiceToken", {
    name: "mcp-portal-agents",
    duration: "8760h",
  });
  const store = yield* SecretsStore.Store.ref("Secrets", CREDENTIAL_BROKER_STACK);
  yield* SecretsStore.Secret("McpAccessClientId", {
    store,
    name: "mcp-access-client-id",
    value: token.clientId.pipe(map((clientId) => Redacted.make(clientId))),
  });
  yield* SecretsStore.Secret("McpAccessClientSecret", {
    store,
    name: "mcp-access-client-secret",
    value: token.clientSecret.pipe(mapEffect(issued)),
  });
  yield* SecretsStore.Secret("McpPortalAccessClientId", {
    store,
    name: `${PREFIX}access-client-id`,
    value: token.clientId.pipe(map((clientId) => Redacted.make(clientId))),
  });
  yield* SecretsStore.Secret("McpPortalAccessClientSecret", {
    store,
    name: `${PREFIX}access-client-secret`,
    value: token.clientSecret.pipe(mapEffect(issued)),
  });
  yield* Access.Policy("McpPortalServiceTokenPolicy", {
    name: `${PREFIX}service-token`,
    decision: "non_identity",
    include: [{ serviceToken: { tokenId: token.serviceTokenId } }],
  });
  return yield* Access.Policy("McpServiceTokenPolicy", {
    name: MCP_SERVICE_TOKEN_POLICY,
    decision: "non_identity",
    include: [{ serviceToken: { tokenId: token.serviceTokenId } }],
  });
});

/** @hime5 mcp-portal.viewer-policies.viewer-policies */
export const viewerPolicies = Effect.gen(function* viewerPolicies() {
  const owner = yield* Access.Policy.ref("OwnerPolicy", OWNER_POLICY_STACK);
  const agents = yield* serviceTokenPolicy;
  return [
    { id: owner.policyId, precedence: 1 },
    { id: agents.policyId, precedence: 2 },
  ];
});
