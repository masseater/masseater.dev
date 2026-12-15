import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, String as Str, MutableHashMap } from "effect";
import { TestClock } from "effect/testing";

import { STATUS } from "#/responses.ts";

import type { Limiter, Bucket } from "./batch-store.ts";
import { BatchStore } from "./batch-store.ts";
import { KeyDigest } from "./config/index.ts";
import { sha256Hex } from "./digest.ts";
import { routed } from "./routes.ts";

/** @hime5 telemetry-sink.routes.test.flooded */
const FLOODED: Limiter = { limit: () => Promise.resolve({ success: false }) };

/** @hime5 telemetry-sink.routes.test.origin */
const ORIGIN = "https://telemetry.masseater.dev";

const anonymous = (path: string): Request => new Request(`${ORIGIN}${path}`);

/** @hime5 telemetry-sink.routes.test.key */
const KEY = "test-key";

const keyed = (path: string, init: RequestInit = {}, key = KEY): Request => {
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${key}`);
  return new Request(`${ORIGIN}${path}`, { ...init, headers });
};

/** @hime5 telemetry-sink.routes.test.memory-bucket */
interface MemoryBucket extends Bucket {
  readonly keys: () => readonly string[];
}

const memoryBucket = (): MemoryBucket => {
  const kept = MutableHashMap.empty<string, ArrayBuffer>();
  return {
    keys: () => kept.pipe(MutableHashMap.keys, Arr.fromIterable),
    put: (key, value) => Promise.resolve(MutableHashMap.set(kept, key, value)),
  };
};

/** @hime5 telemetry-sink.routes.test.open */
const OPEN: Limiter = { limit: () => Promise.resolve({ success: true }) };

/** @hime5 telemetry-sink.routes.test.now */
const NOW = Date.parse("2026-12-02T05:00:00Z");

const served = Effect.fn("test.served")(function* served(
  request: Request,
  bucket: Bucket,
  limiter: Limiter = OPEN,
) {
  const digest = yield* sha256Hex(new TextEncoder().encode(KEY));
  yield* TestClock.setTime(NOW);
  return yield* routed(request).pipe(
    Effect.provideService(BatchStore, {
      BUCKET: bucket,
      LIMITER: limiter,
      OTLP_LIMITER: limiter,
    }),
    Effect.provideService(KeyDigest, digest),
  );
});

/** @hime5 telemetry-sink.routes.test.stored */
const STORED = "batches/2026-12-02/session_1/3.json";

/** @hime5 telemetry-sink.routes.test.body */
const BODY = "gzipped";

/** @hime5 telemetry-sink.routes.test.spans */
const SPANS = '{"resourceSpans":[]}';

/** @hime5 telemetry-sink.routes.test.logs */
const LOGS = '{"resourceLogs":[]}';

/** @hime5 telemetry-sink.routes.test.metrics */
const METRICS = '{"resourceMetrics":[]}';

/** @hime5 telemetry-sink.routes.test.digest */
const DIGEST = /[0-9a-f]{64}/u;
const withoutId = (key: string): string => Str.replace(DIGEST, "ID")(key);

describe("routed refuses", () => {
  it.effect("a caller without the key", () =>
    Effect.gen(function* refusesWithoutKey() {
      const response = yield* served(anonymous("/v1/batches"), memoryBucket());

      expect(response.status).toBe(STATUS.unauthorized);
    }),
  );

  it.effect("a wrong key", () =>
    Effect.gen(function* refusesWrongKey() {
      const response = yield* served(keyed("/v1/batches", {}, "wrong"), memoryBucket());

      expect(response.status).toBe(STATUS.unauthorized);
    }),
  );

  it.effect("a flood before checking the key", () =>
    Effect.gen(function* refusesFlood() {
      const response = yield* served(keyed("/v1/batches"), memoryBucket(), FLOODED);

      expect(response.status).toBe(STATUS.tooMany);
    }),
  );

  it.effect("an empty batch, any read and an unknown path", () =>
    Effect.gen(function* refusesMalformed() {
      const bucket = memoryBucket();
      const empty = yield* served(keyed("/v1/batches/s/1", { method: "PUT", body: "" }), bucket);
      const list = yield* served(keyed("/v1/batches?prefix=2026-12"), bucket);
      const read = yield* served(keyed("/v1/batches/2026-12-02/s/9.json.gz"), bucket);
      const unknown = yield* served(keyed("/v1/other"), bucket);

      expect([empty.status, list.status, read.status, unknown.status]).toStrictEqual([
        STATUS.badRequest,
        STATUS.notFound,
        STATUS.notFound,
        STATUS.notFound,
      ]);
    }),
  );
});

describe("routed keeps", () => {
  it.effect("a batch under the day it arrived", () =>
    Effect.gen(function* keepsBatch() {
      const bucket = memoryBucket();
      const put = yield* served(
        keyed("/v1/batches/session_1/3", { method: "PUT", body: BODY }),
        bucket,
      );

      expect(put.status).toBe(STATUS.created);
      expect(bucket.keys()).toStrictEqual([STORED]);
    }),
  );

  it.effect("a zstd batch under the suffix of its encoding", () =>
    Effect.gen(function* keepsZstdBatch() {
      const bucket = memoryBucket();
      const headers = { "content-encoding": "zstd" };
      yield* served(
        keyed("/v1/batches/session_1/3", { method: "PUT", body: BODY, headers }),
        bucket,
      );

      expect(bucket.keys()).toStrictEqual(["batches/2026-12-02/session_1/3.json.zst"]);
    }),
  );

  it.effect("no batch in an encoding the sink has no suffix for", () =>
    Effect.gen(function* refusesGzipBatch() {
      const bucket = memoryBucket();
      const headers = { "content-encoding": "gzip" };
      const put = yield* served(
        keyed("/v1/batches/session_1/3", { method: "PUT", body: BODY, headers }),
        bucket,
      );

      expect([put.status, bucket.keys()]).toStrictEqual([STATUS.unsupportedEncoding, []]);
    }),
  );
});

const unkeyed = (path: string, body: string, headers: HeadersInit = {}): Request =>
  new Request(`https://telemetry.masseater.dev${path}`, { method: "POST", body, headers });

describe("routed keeps OTLP", () => {
  it.effect("refuses a flood of exports", () =>
    Effect.gen(function* refusesOtlpFlood() {
      const response = yield* served(unkeyed("/v1/logs", LOGS), memoryBucket(), FLOODED);

      expect(response.status).toBe(STATUS.tooMany);
    }),
  );

  it.effect("traces and logs without a key, under the signal and the day they arrived", () =>
    Effect.gen(function* keepsOtlp() {
      const bucket = memoryBucket();
      const traces = yield* served(unkeyed("/v1/traces", SPANS), bucket);
      const logs = yield* served(unkeyed("/v1/logs", LOGS), bucket);
      const metrics = yield* served(unkeyed("/v1/metrics", METRICS), bucket);
      const profiles = yield* served(unkeyed("/v1/profiles", METRICS), bucket);

      expect([traces.status, logs.status, metrics.status, profiles.status]).toStrictEqual([
        STATUS.ok,
        STATUS.ok,
        STATUS.ok,
        STATUS.unauthorized,
      ]);
      expect(Arr.map(bucket.keys(), withoutId)).toStrictEqual([
        "otlp/traces/2026-12-02/ID.jsonl",
        "otlp/logs/2026-12-02/ID.jsonl",
        "otlp/metrics/2026-12-02/ID.jsonl",
      ]);
    }),
  );

  it.effect("keeps a compressed export under the suffix of its encoding", () =>
    Effect.gen(function* keepsCompressedOtlp() {
      const bucket = memoryBucket();
      yield* served(unkeyed("/v1/traces", SPANS, { "content-encoding": "zstd" }), bucket);
      yield* served(unkeyed("/v1/logs", LOGS, { "content-encoding": "gzip" }), bucket);

      expect(Arr.map(bucket.keys(), withoutId)).toStrictEqual([
        "otlp/traces/2026-12-02/ID.jsonl.zst",
        "otlp/logs/2026-12-02/ID.jsonl.gz",
      ]);
    }),
  );
});
