import { R2, RateLimit, RateLimitBinding, Telemetry, Worker } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { Effect, Hash, Layer, Logger } from "effect";
import { HttpServerRequest, toWeb } from "effect/http/HttpServerRequest";
import { fromWeb } from "effect/http/HttpServerResponse";

import { APP_NAME, PREFIX, TELEMETRY_HOST } from "#/app-name.ts";
import { BatchStore } from "#/batch-store.ts";
import { LIMITS, SECONDS_PER_DAY } from "#/config/index.ts";

import { routed } from "./routes.ts";

/** @hime5 telemetry-sink.telemetry.batches */
export const Batches = R2.Bucket("Batches", {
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

/** @hime5 telemetry-sink.telemetry.limiter */
const LIMITER = RateLimit("LIMITER", {
  namespaceId: Math.abs(Hash.string(APP_NAME)),
  simple: { limit: LIMITS.requestsPerMinute, period: 60 },
});

/** @hime5 telemetry-sink.telemetry.otlp-limiter */
const OTLP_LIMITER = RateLimit("OTLP_LIMITER", {
  namespaceId: Math.abs(Hash.string(`${APP_NAME}-otlp`)),
  simple: { limit: LIMITS.otlpPerMinute, period: 60 },
});

/** @hime5 telemetry-sink.telemetry.web-request */
const webRequest = HttpServerRequest.pipe(Effect.flatMap((request) => toWeb(request)));

/** @hime5 telemetry-sink.telemetry.bindings */
const bindings = Layer.mergeAll(
  Telemetry({ enabled: false }),
  R2.ReadWriteBucketBinding,
  RateLimitBinding,
  Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]),
);

export default class TelemetryWorker extends Worker<TelemetryWorker>()(
  "Telemetry",
  {
    main: import.meta.url,
    limits: { cpuMs: 200 },
    name: `${PREFIX}worker`,
    logpush: true,
    domain: TELEMETRY_HOST,
    workersDev: false,
    observability: {
      enabled: true,
      logs: { enabled: true, invocationLogs: false, persist: true },
      issues: { enabled: true },
    },
  },
  Effect.gen(function* telemetry() {
    const bucket = yield* R2.ReadWriteBucket(Batches);
    const limiter = yield* LIMITER;
    const otlpLimiter = yield* OTLP_LIMITER;
    const store = Effect.all(
      { BUCKET: bucket.raw, LIMITER: limiter.raw, OTLP_LIMITER: otlpLimiter.raw },
      { concurrency: 1 },
    );
    return {
      fetch: Effect.all([webRequest, store], { concurrency: 1 }).pipe(
        Effect.flatMap(([request, env]) =>
          routed(request).pipe(Effect.provideService(BatchStore, env)),
        ),
        Effect.map((response) => fromWeb(response)),
        Effect.orDie,
      ),
    };
  }).pipe(Effect.provide(bindings)),
) {}
