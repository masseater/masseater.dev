import { bootstrapSampledStackProps } from "@r_masseater/cloudflare-site/traced-providers";
import { Stack, makeRandom } from "alchemy";
import type { CompiledStack } from "alchemy";
import { Effect } from "effect";
import type { ConfigError } from "effect/Config";

import { APP_NAME, requireAppPrefix } from "#/app-name.ts";
import { edgeGuard } from "#/guard-edge/index.ts";
import { accountResources } from "#/provision-account/index.ts";
import { DOMAIN } from "#/redirect-moved-hosts/index.ts";

/** @hime5 cloudflare-account.alchemy-run.sampling */
const SAMPLING = { traceSampleRate: 0.1 };

/** @hime5 cloudflare-account.alchemy-run.stack */
const stack: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  APP_NAME,
  bootstrapSampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    yield* edgeGuard({ appName: APP_NAME, domain: DOMAIN });
    yield* accountResources(APP_NAME);
    yield* makeRandom("VisitorSalt");
    yield* requireAppPrefix;
    return {};
  }),
);

export default stack;
