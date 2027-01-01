import {
  CronEventSourceLive,
  R2,
  RateLimit,
  RateLimitBinding,
  Worker,
  cron,
} from "@alchemy.run/cloudflare";
import { Effect, Hash, Layer, Logger } from "effect";
import { HttpServerRequest, toWeb } from "effect/http/HttpServerRequest";
import { fromWeb } from "effect/http/HttpServerResponse";

import { APP_NAME, PREFIX, TELEMETRY_HOST } from "#/app-name.ts";
import { BatchStore } from "#/batch-store.ts";
import { Batches, BatchesBeforeJapan } from "#/batches-bucket.ts";
import { LIMITS } from "#/config/index.ts";
import { copyMissing } from "#/copy-missing.ts";

import { routed } from "./routes.ts";

/** @hime5 telemetry-sink.telemetry.copy-cron */
const COPY_CRON = "* * * * *";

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
  R2.ReadWriteBucketBinding,
  RateLimitBinding,
  CronEventSourceLive,
  Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]),
);

export default class TelemetryWorker extends Worker<TelemetryWorker>()(
  "Telemetry",
  {
    main: import.meta.url,
    limits: { cpuMs: 30_000 },
    name: `${PREFIX}worker`,
    logpush: true,
    domain: TELEMETRY_HOST,
    workersDev: false,
    observability: {
      enabled: true,
      logs: { enabled: true, invocationLogs: false, persist: true },
      traces: { enabled: false },
      issues: { enabled: true },
    },
  },
  Effect.gen(function* telemetry() {
    const bucket = yield* R2.ReadWriteBucket(Batches);
    const before = yield* R2.ReadWriteBucket(BatchesBeforeJapan);
    const limiter = yield* LIMITER;
    const otlpLimiter = yield* OTLP_LIMITER;
    const store = Effect.all(
      { BUCKET: bucket.raw, LIMITER: limiter.raw, OTLP_LIMITER: otlpLimiter.raw },
      { concurrency: 1 },
    );
    yield* cron(COPY_CRON, () =>
      Effect.all({ from: before.raw, to: bucket.raw }, { concurrency: 1 }).pipe(
        Effect.flatMap(copyMissing),
        Effect.orDie,
      ),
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
