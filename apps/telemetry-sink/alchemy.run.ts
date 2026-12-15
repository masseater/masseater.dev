import { R2, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { demotionsNamespace } from "@masseater.dev/cloudflare-account/demotions";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { RemovalPolicy, Stack } from "alchemy";
import { Effect, Hash } from "effect";

import { APP_NAME, PREFIX, TELEMETRY_HOST, requireAppPrefix } from "./src/app-name.ts";
import { LIMITS, SECONDS_PER_DAY } from "./src/config/index.ts";

/** @hime5 telemetry-sink.alchemy.run.limiter */
const LIMITER = Workers.RateLimit("LIMITER", {
  namespaceId: Math.abs(Hash.string(APP_NAME)),
  simple: { limit: LIMITS.requestsPerMinute, period: 60 },
});

/** @hime5 telemetry-sink.alchemy.run.otlp-limiter */
const OTLP_LIMITER = Workers.RateLimit("OTLP_LIMITER", {
  namespaceId: Math.abs(Hash.string(`${APP_NAME}-otlp`)),
  simple: { limit: LIMITS.otlpPerMinute, period: 60 },
});

/** @hime5 telemetry-sink.alchemy.run.worker */
const worker = Effect.gen(function* worker() {
  const BUCKET = yield* R2.Bucket("Batches", {
    name: `${PREFIX}batches`,
    lifecycleRules: [
      {
        id: "expire",
        deleteObjectsTransition: {
          condition: { type: "Age", maxAge: LIMITS.retentionDays * SECONDS_PER_DAY },
        },
      },
    ],
  }).pipe(RemovalPolicy.protect());
  return yield* Workers.Worker("Telemetry", {
    limits: { cpuMs: 200 },
    name: `${PREFIX}worker`,
    main: "./src/telemetry.ts",
    logpush: true,
    domain: TELEMETRY_HOST,
    workersDev: false,
    observability: {
      enabled: true,
      logs: { enabled: true, invocationLogs: false, persist: true },
      traces: { enabled: false },
      issues: { enabled: true },
    },
    env: { BUCKET, LIMITER, OTLP_LIMITER },
  });
});

export type TelemetryEnv = InferEnv<typeof worker>;

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* worker;
    yield* demotionsNamespace();
    yield* requireAppPrefix;
    return { url };
  }),
);
