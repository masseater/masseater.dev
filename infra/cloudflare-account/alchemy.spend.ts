import { providers } from "@alchemy.run/cloudflare";
import { Stack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { localState } from "alchemy/State";
import { Effect, Layer } from "effect";
import type { ConfigError } from "effect/Config";

import { PREFIX, requireAppPrefix } from "#/app-name.ts";
import { spendLimitProvider, spendLimits } from "#/cap-spend/index.ts";

/** @hime5 cloudflare-account.alchemy-spend.stack */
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
