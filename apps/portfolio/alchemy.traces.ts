import { providers, state } from "@alchemy.run/cloudflare";
import { traceSink } from "@r_masseater/workers-otel/workers-tracing/alchemy";
import { Stack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { Effect } from "effect";
import type { ConfigError } from "effect/Config";

import { APP_NAME, PREFIX, TRACE_DESTINATION } from "./src/app/app-name.ts";

/** @hime5 portfolio.alchemy.traces.stack */
const stack: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  `${PREFIX}traces`,
  { providers: providers(), state: state() },
  Effect.gen(function* traces() {
    const destination = yield* traceSink({
      destination: TRACE_DESTINATION,
      workerName: `${APP_NAME}-trace-sink`,
      logpush: true,
      cpuMs: 900,
    });
    return { slug: destination.slug };
  }),
);

export default stack;
