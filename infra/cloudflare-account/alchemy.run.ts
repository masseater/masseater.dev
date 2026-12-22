import { providers, state } from "@alchemy.run/cloudflare";
import { withWorkersTracing } from "@r_masseater/workers-otel/workers-tracing/alchemy";
import { Stack, makeRandom } from "alchemy";
import type { CompiledStack } from "alchemy";
import { Effect, Layer } from "effect";
import type { ConfigError } from "effect/Config";

import { APP_NAME, requireAppPrefix } from "#/app-name.ts";
import { edgeGuard } from "#/guard-edge/index.ts";
import { accountResources, bucketObjectProvider } from "#/provision-account/index.ts";
import { DOMAIN, STATE_OBSERVABILITY } from "#/redirect-moved-hosts/index.ts";

/** @hime5 cloudflare-account.alchemy-run.sampled-providers */
const sampledProviders = providers().pipe(withWorkersTracing({ traceSampleRate: 0.1 }));

/** @hime5 cloudflare-account.alchemy-run.stack */
const stack: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  APP_NAME,
  {
    providers: bucketObjectProvider.pipe(Layer.provideMerge(sampledProviders)),
    state: state({ observability: STATE_OBSERVABILITY }),
  },
  Effect.gen(function* stack() {
    yield* edgeGuard({ appName: APP_NAME, domain: DOMAIN });
    yield* accountResources(APP_NAME);
    yield* makeRandom("VisitorSalt");
    yield* requireAppPrefix;
    return {};
  }),
);

export default stack;
