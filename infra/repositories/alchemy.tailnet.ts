import { providers, state } from "@alchemy.run/cloudflare";
import { Stack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { Effect, Layer } from "effect";
import type { ConfigError } from "effect/Config";

import { TAILNET_STACK } from "./src/join-tailnet/index.ts";
import type { Federation } from "./src/join-tailnet/index.ts";
import { agentTrust, tailscaleProviders } from "./src/trust-tailscale/index.ts";

/** @hime5 repositories.alchemy.tailnet.tailnet-providers */
const tailnetProviders = Layer.provideMerge(tailscaleProviders, providers());

/** @hime5 repositories.alchemy.tailnet.state-observability */
const STATE_OBSERVABILITY = {
  enabled: true,
  logs: { enabled: true, invocationLogs: false },
};

/** @hime5 repositories.alchemy.tailnet.tailnet */
const tailnet: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  TAILNET_STACK,
  {
    providers: tailnetProviders,
    state: state({ observability: STATE_OBSERVABILITY }),
  },
  agentTrust.pipe(
    Effect.map(
      (trust) =>
        ({
          TAILNET_CLIENT_ID: trust.keyId,
          TAILNET_AUDIENCE: trust.audience,
        }) satisfies Readonly<Record<keyof Federation, unknown>>,
    ),
  ),
);

export default tailnet;
