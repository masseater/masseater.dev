import { accountResources } from "@masseater.dev/cloudflare-account/account";
import { edgeGuard } from "@masseater.dev/cloudflare-account/edge-guard";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack, Stage } from "alchemy";
import type { CompiledStack } from "alchemy";
import { Effect, Option } from "effect";
import type { ConfigError } from "effect/Config";

import { APP_NAME, requireAppPrefix } from "./src/app/app-name.ts";
import { PRODUCTION_STAGE, web } from "./src/app/web-stack.ts";
import { DOMAIN } from "./src/shared/config/zone.ts";

/** @hime5 portfolio.alchemy.run.owned-zone */
const OWNED_ZONE = Option.some(DOMAIN);

/** @hime5 portfolio.alchemy.run.stack */
const stack: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* web;
    if ((yield* Stage) === PRODUCTION_STAGE) {
      yield* Option.match(OWNED_ZONE, {
        onNone: () => Effect.void,
        onSome: (domain) => edgeGuard({ appName: APP_NAME, domain }),
      });
      yield* accountResources(APP_NAME);
    }
    yield* requireAppPrefix;
    return { url };
  }),
);

export default stack;
