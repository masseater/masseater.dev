import { SecretsStore, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { ownerAccess } from "@masseater.dev/cloudflare-account/owner-access";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { ownerStack } from "@masseater.dev/owner-stack";
import { website } from "@masseater.dev/plover/stack";
import type {
  CredentialStatusRpc,
  MoneyPortalRpc,
  SchedulesRpc,
  SlidesRpc,
  WatashiPortalRpc,
} from "@masseater.dev/portal-protocol";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { SITE_HOST } from "./src/shared/config/site.ts";

/** @hime5 portal.alchemy.run.prod */
const PROD = "prod";

/** @hime5 portal.alchemy.run.upstreams */
const upstreams = Effect.gen(function* upstreams() {
  const holder = yield* ownerStack;
  const personal = yield* Workers.Worker.ref("Decks", holder);
  const watashi = yield* Workers.Worker.ref("Portal", {
    stack: "masseater-dev-watashi-mcp",
    stage: PROD,
  });
  const sundries = yield* Workers.Worker.ref("Mcp", {
    stack: "masseater-dev-sundries",
    stage: PROD,
  });
  const holon = yield* Workers.Worker.ref("Mcp", {
    stack: "masseater-dev-holon",
    stage: PROD,
  });
  const broker = yield* Workers.Worker.ref("CredentialBroker", {
    stack: "masseater-dev-credential-broker",
    stage: PROD,
  });
  const mcpPortal = { stack: "mcp-portal", stage: PROD };
  const MCP_ACCESS_CLIENT_ID = yield* SecretsStore.Secret.ref("McpAccessClientId", mcpPortal);
  const MCP_ACCESS_CLIENT_SECRET = yield* SecretsStore.Secret.ref(
    "McpAccessClientSecret",
    mcpPortal,
  );
  return {
    PERSONAL: Workers.WorkerEntrypoint(personal),
    WATASHI: Workers.WorkerEntrypoint<WatashiPortalRpc>(watashi, "WatashiPortal"),
    MONEY: Workers.WorkerEntrypoint<MoneyPortalRpc>(watashi, "MoneyPortal"),
    SLIDES: Workers.WorkerEntrypoint<SlidesRpc>(sundries, "Slides"),
    CREDENTIALS: Workers.WorkerEntrypoint<CredentialStatusRpc>(broker, "CredentialStatus"),
    SCHEDULES: Workers.WorkerEntrypoint<SchedulesRpc>(holon, "Schedules"),
    MCP_ACCESS_CLIENT_ID,
    MCP_ACCESS_CLIENT_SECRET,
  };
});

/** @hime5 portal.alchemy.run.web */
const web = Effect.gen(function* web() {
  const access = yield* ownerAccess({
    id: "PortalAccess",
    name: `${PREFIX}access`,
    host: SITE_HOST,
    loopbackClients: false,
  });
  return yield* website("Web", {
    limits: { cpuMs: 1100 },
    name: `${PREFIX}web`,
    domain: SITE_HOST,
    workersDev: false,
    env: { ...access, ...(yield* upstreams) },
  });
});

export type WebEnv = InferEnv<typeof web>;

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* web;
    yield* requireAppPrefix;
    return { url };
  }),
);
