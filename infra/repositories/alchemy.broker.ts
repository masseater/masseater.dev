import {
  CloudflareEnvironment,
  SecretsStore,
  Workers,
  Zone,
  providers,
  state,
} from "@alchemy.run/cloudflare";
import type { ClaudeRequestsRpc } from "@masseater.dev/exposure-protocol/claude-requests";
import { withWorkersTracing } from "@r_masseater/workers-otel/workers-tracing/alchemy";
import { Stack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Config, Effect } from "effect";
import type { ConfigError } from "effect/Config";

import { ciKeys, encodedGrants, githubAppStore } from "./src/broker-env.ts";
import {
  CREDENTIAL_BROKER_AUDIENCE,
  HOURLY_CRON,
  PREFIX,
  QUEUE_CRON,
  TRACE_DESTINATION,
} from "./src/config/index.ts";
import { tailnetFederation } from "./src/join-tailnet/index.ts";

/** @hime5 repositories.alchemy.broker.domain */
const DOMAIN = "masseater.dev";

/** @hime5 repositories.alchemy.broker.credential-broker-host */
const CREDENTIAL_BROKER_HOST = `credentials.${DOMAIN}`;

/** @hime5 repositories.alchemy.broker.holon */
const HOLON = { stack: "masseater-dev-holon", stage: "prod" } as const;

/** @hime5 repositories.alchemy.broker.traced-providers */
const tracedProviders = withWorkersTracing({
  destinations: [TRACE_DESTINATION],
  traceSampleRate: 0.1,
  logSampleRate: 0.1,
})(providers());

/** @hime5 repositories.alchemy.broker.state-observability */
const STATE_OBSERVABILITY = {
  enabled: true,
  logs: { enabled: true, invocationLogs: false },
};

/** @hime5 repositories.alchemy.broker.broker */
const broker: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  CREDENTIAL_BROKER_AUDIENCE,
  {
    providers: tracedProviders,
    state: state({ observability: STATE_OBSERVABILITY }),
  },
  Effect.gen(function* stack() {
    const { accountId } = yield* yield* CloudflareEnvironment;
    const zoneId = yield* Zone.resolveZoneId({ accountId, zone: DOMAIN, hostname: DOMAIN }).pipe(
      Effect.orDie,
    );
    const store = yield* SecretsStore.Store("Secrets");
    const ROOT_TOKEN = yield* SecretsStore.Secret("CredentialRootToken", {
      store,
      name: `${PREFIX}credential-root-token`,
      value: yield* Config.Redacted("CLOUDFLARE_API_TOKEN"),
    });
    const keys = yield* ciKeys(store);
    const appStore = yield* githubAppStore;
    const grants = yield* encodedGrants({ accountId, zoneId });
    const holon = yield* Workers.Worker.ref("Mcp", HOLON);
    const { url } = yield* Workers.Worker("CredentialBroker", {
      limits: { cpuMs: 400 },
      name: CREDENTIAL_BROKER_AUDIENCE,
      main: "./src/credential-broker.ts",
      logpush: true,
      domain: CREDENTIAL_BROKER_HOST,
      workersDev: false,
      crons: [HOURLY_CRON, QUEUE_CRON],
      env: {
        ROOT_TOKEN,
        ...keys,
        ...appStore,
        ACCOUNT_ID: accountId,
        ...grants,
        ...(yield* tailnetFederation),
        CLAUDE_REQUESTS: Workers.WorkerEntrypoint<ClaudeRequestsRpc>(holon, "ClaudeRequests"),
      },
    });
    return { url };
  }).pipe(adopt(true)),
);

export default broker;
