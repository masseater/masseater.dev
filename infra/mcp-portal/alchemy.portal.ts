import {
  Access,
  ApiToken,
  CloudflareEnvironment,
  DNS,
  Zone,
  providers,
  state,
} from "@alchemy.run/cloudflare";
import {
  createAccessApplicationForAccount,
  deleteAccessApplicationForAccount,
  updateAccessAiControlMcpPortal,
  updateAccessApplicationForAccount,
} from "@distilled.cloud/cloudflare/zero-trust";
import type {
  AccessAiControlsMcpPortalsUpdateRequestCodeMode,
  AccessAiControlsMcpPortalsUpdateRequestServersList,
  CreateAccessApplicationForAccountRequest,
} from "@distilled.cloud/cloudflare/zero-trust";
import { Resource as defineResource, Stack as defineStack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { succeed as succeedProvider } from "alchemy/Provider";
import { Array as Arr, Option, pipe } from "effect";
import type { ConfigError } from "effect/Config";
import {
  all,
  as,
  asVoid,
  catchTag,
  die,
  flatMap,
  flatten,
  fn,
  gen,
  map,
  orDie,
  succeed,
  void as unit,
} from "effect/Effect";
import type { Effect, Success } from "effect/Effect";
import { mergeAll, provideMerge } from "effect/Layer";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { viewerPolicies } from "./src/viewer-policies.ts";

/** @hime5 mcp-portal.alchemy.portal.mcp-access-app */
const MCP_ACCESS_APP = "MasseaterDev.McpAccessApplication";

/** @hime5 mcp-portal.alchemy.portal.portal-servers */
const PORTAL_SERVERS = "MasseaterDev.McpPortalServers";

/** @hime5 mcp-portal.alchemy.portal.portal-host */
const PORTAL_HOST = "mcp.masseater.dev";

/** @hime5 mcp-portal.alchemy.portal.portal-gateway */
const PORTAL_GATEWAY = "gateway.agents.cloudflare.com";

/** @hime5 mcp-portal.alchemy.portal.session-duration */
const sessionDuration = "720h";

/** @hime5 mcp-portal.alchemy.portal.oauth */
const oauth = succeed({ authType: "oauth", isSharedOauthCallbackEnabled: true } as const);

/** @hime5 mcp-portal.alchemy.portal.cloudflare-reader */
const cloudflareReader = ApiToken.AccountApiToken.ref("CloudflareReader", {
  stack: "masseater-dev",
  stage: "prod",
}).pipe(map(({ value }) => ({ authType: "bearer", authCredentials: value }) as const));

/** @hime5 mcp-portal.alchemy.portal.upstreams */
const upstreams = [
  { id: "watashi", url: "https://watashi.masseater.dev/mcp", auth: oauth },
  { id: "sundries", url: "https://sundries.masseater.dev/mcp", auth: oauth },
  { id: "holon", url: "https://holon.masseater.dev/mcp", auth: oauth },
  { id: "artifacts", url: "https://artifacts.masseater.dev/mcp", auth: oauth },
  { id: "mirucord", url: "https://mirucord.masseater.dev/mcp", auth: oauth },
  { id: "twilog", url: "https://twilog.masseater.dev/mcp", auth: oauth },
  { id: "flovia", url: "https://api.flovia.dev/mcp", auth: oauth },
  { id: "cloudflare", url: "https://mcp.cloudflare.com/mcp", auth: cloudflareReader },
] as const;

type McpAccessApplicationResource = defineResource<
  typeof MCP_ACCESS_APP,
  Readonly<
    Required<
      Pick<
        CreateAccessApplicationForAccountRequest,
        "name" | "type" | "destinations" | "policies" | "sessionDuration"
      >
    > &
      Pick<CreateAccessApplicationForAccountRequest, "oauthConfiguration">
  >,
  Readonly<{ accountId: string; appId: string }>
>;

const mcpAccessApplication = defineResource<McpAccessApplicationResource>(MCP_ACCESS_APP);

type PortalServersResource = defineResource<
  typeof PORTAL_SERVERS,
  Readonly<{
    portalId: string;
    servers: AccessAiControlsMcpPortalsUpdateRequestServersList;
    codeMode: AccessAiControlsMcpPortalsUpdateRequestCodeMode;
  }>,
  Readonly<{ accountId: string; portalId: string }>
>;

const portalServers = defineResource<PortalServersResource>(PORTAL_SERVERS);

/** @hime5 mcp-portal.alchemy.portal.account-id-of */
const accountIdOf = flatten(CloudflareEnvironment).pipe(map(({ accountId }) => accountId));

/** @hime5 mcp-portal.alchemy.portal.mcp-access-application-provider */
const mcpAccessApplicationProvider = succeedProvider(mcpAccessApplication, {
  reconcile: ({ news, output }) =>
    gen(function* reconcileApplication() {
      const accountId = yield* accountIdOf;
      const saved = yield* Option.match(
        Option.fromNullishOr(output).pipe(Option.map(({ appId }) => appId)),
        {
          onNone: () => createAccessApplicationForAccount({ accountId, ...news }),
          onSome: (appId) => updateAccessApplicationForAccount({ accountId, appId, ...news }),
        },
      );
      return yield* Option.match(Option.fromNullishOr(saved.id), {
        onNone: () => die(new Error(`Access application ${news.name} has no id`)),
        onSome: (appId) => succeed({ accountId, appId }),
      });
    }),
  delete: ({ output }) =>
    deleteAccessApplicationForAccount(output).pipe(
      catchTag("AccessApplicationNotFound", () => unit),
    ),
});

/** @hime5 mcp-portal.alchemy.portal.portal-servers-provider */
const portalServersProvider = succeedProvider(portalServers, {
  reconcile: ({ news }) =>
    accountIdOf.pipe(
      flatMap((accountId) =>
        updateAccessAiControlMcpPortal({
          accountId,
          id: news.portalId,
          servers: news.servers,
          codeMode: news.codeMode,
        }).pipe(as({ accountId, portalId: news.portalId })),
      ),
    ),
  delete: ({ output }) =>
    updateAccessAiControlMcpPortal({
      accountId: output.accountId,
      id: output.portalId,
      servers: [],
    }).pipe(
      asVoid,
      catchTag("McpPortalNotFound", () => unit),
    ),
});

/** @hime5 mcp-portal.alchemy.portal.mcp-portal-providers */
const mcpPortalProviders = mergeAll(mcpAccessApplicationProvider, portalServersProvider);

/** @hime5 mcp-portal.alchemy.portal.portal-dns */
const portalDns = gen(function* portalDns() {
  const accountId = yield* accountIdOf;
  const zoneId = yield* Zone.resolveZoneId({
    accountId,
    zone: PORTAL_HOST,
    hostname: PORTAL_HOST,
  }).pipe(orDie);
  yield* DNS.Record("McpPortalCname", {
    zoneId,
    name: PORTAL_HOST,
    type: "CNAME",
    content: PORTAL_GATEWAY,
    proxied: true,
  });
});

type AppPolicies = Success<typeof viewerPolicies>;

const upstreamServers = fn("upstreamServers")(function* upstreamServers(
  policies: readonly Readonly<AppPolicies[number]>[],
) {
  return yield* all(
    pipe(
      upstreams,
      Arr.map(({ id, url, auth }) =>
        gen(function* upstreamServer() {
          const server = yield* Access.McpServer(`${id}McpServer`, {
            serverId: id,
            name: `${PREFIX}${id}`,
            hostname: url,
            ...(yield* auth),
          });
          yield* mcpAccessApplication(`${id}McpServerAccess`, {
            name: `MCP ${id}`,
            type: "mcp",
            destinations: [{ type: "via_mcp_server_portal", mcpServerId: server.serverId }],
            policies: [...policies],
            sessionDuration,
          });
          return { serverId: server.serverId, onBehalf: false };
        }),
      ),
    ),
    { concurrency: 1 },
  );
});

/** @hime5 mcp-portal.alchemy.portal.mcp-portal */
const mcpPortal = gen(function* mcpPortal() {
  yield* portalDns;
  const portal = yield* Access.McpPortal("McpPortal", {
    portalId: "personal",
    name: `${PREFIX}masseater`,
    hostname: PORTAL_HOST,
  });
  const policies = yield* viewerPolicies;
  yield* mcpAccessApplication("McpPortalAccess", {
    name: "MCP portal",
    type: "mcp_portal",
    destinations: [{ type: "public", uri: PORTAL_HOST }],
    policies,
    sessionDuration,
    oauthConfiguration: {
      enabled: true,
      grant: { accessTokenLifetime: "15m", sessionDuration },
      dynamicClientRegistration: {
        enabled: true,
        allowedUris: [
          "https://claude.ai/api/mcp/auth_callback",
          "https://agent.meta.ai/api/hatch/oauth/callback",
          "https://oauth-redirect.googleusercontent.com/r/*",
          "https://oauth-redirect-sandbox.googleusercontent.com/r/*",
          "https://oauth-redirect-test.googleusercontent.com/r/*",
          "https://oauth-redirect.googleusercontent.com/a/*",
          "https://oauth-redirect-sandbox.googleusercontent.com/a/*",
          "https://oauth-redirect-test.googleusercontent.com/a/*",
        ],
      },
    },
  });
  const servers = yield* upstreamServers(policies);
  yield* portalServers("McpPortalServers", {
    portalId: portal.portalId,
    servers,
    codeMode: "default_on",
  });
  return `https://${PORTAL_HOST}/mcp`;
});

/** @hime5 mcp-portal.alchemy.portal.stack-providers */
const stackProviders = mcpPortalProviders.pipe(provideMerge(providers()));

/** @hime5 mcp-portal.alchemy.portal.state-observability */
const STATE_OBSERVABILITY = {
  enabled: true,
  logs: { enabled: true, invocationLogs: false },
};

/** @hime5 mcp-portal.alchemy.portal.stack */
const stack: Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = defineStack(
  APP_NAME,
  { providers: stackProviders, state: state({ observability: STATE_OBSERVABILITY }) },
  gen(function* stack() {
    const url = yield* mcpPortal;
    yield* requireAppPrefix;
    return url;
  }),
);

export default stack;
