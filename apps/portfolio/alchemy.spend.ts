import { providers, state } from "@alchemy.run/cloudflare";
import { spendLimitProvider, spendLimits } from "@masseater.dev/cloudflare-account/spend";
import { Stack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { Effect, Layer } from "effect";
import type { ConfigError } from "effect/Config";

import { PREFIX } from "./src/app-name.ts";
import { STATE_OBSERVABILITY } from "./src/config/index.ts";

/** @hime5 portfolio.alchemy.spend.stack */
const stack: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  `${PREFIX}spend`,
  {
    providers: Layer.provideMerge(spendLimitProvider, providers()),
    state: state({ observability: STATE_OBSERVABILITY }),
  },
  Effect.asVoid(spendLimits),
);

export default stack;
