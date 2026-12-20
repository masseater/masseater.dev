import { providers } from "@alchemy.run/cloudflare";
import { spendLimitProvider, spendLimits } from "@masseater.dev/cloudflare-account/spend";
import { Stack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { localState } from "alchemy/State";
import { Effect, Layer } from "effect";
import type { ConfigError } from "effect/Config";

import { PREFIX, requireAppPrefix } from "./src/app-name.ts";

/** @hime5 portfolio.alchemy.spend.stack */
const stack: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  `${PREFIX}spend`,
  {
    providers: Layer.provideMerge(spendLimitProvider, providers()),
    state: localState(),
  },
  Effect.gen(function* spend() {
    const limits = yield* spendLimits;
    yield* requireAppPrefix;
    return { limits: limits.length };
  }),
);

export default stack;
