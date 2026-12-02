import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, String as Str } from "effect";

import { STATUS } from "#/shared/lib/responses.ts";

import {
  FLOODED,
  anonymous,
  keyed,
  memoryBucket,
  FIRST_CALLS,
  KEPT_ONCE,
  NONE_COUNTED,
  SECOND_CALLS,
  TALLIED,
  resetUsage,
  served,
  usageExport,
  usageRows,
} from "./routes.test.support.ts";

const STORED = "batches/2026-12-02/session_1/3.json.gz";
const BODY = "gzipped";
const SPANS = '{"resourceSpans":[]}';
const LOGS = '{"resourceLogs":[]}';
const METRICS = '{"resourceMetrics":[]}';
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
});

const unkeyed = (path: string, body: string): Request =>
  new Request(`https://telemetry.masseater.dev${path}`, { method: "POST", body });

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
});

describe("routed tallies usage", () => {
  it.effect(
    "adds the calls of each export to the day it arrived, keeping the ones never called",
    () =>
      Effect.gen(function* talliesUsage() {
        yield* resetUsage;
        const bucket = memoryBucket();
        const firstBody = yield* usageExport(FIRST_CALLS);
        const secondBody = yield* usageExport(SECOND_CALLS);
        const first = yield* served(unkeyed("/v1/metrics", firstBody), bucket);
        const second = yield* served(unkeyed("/v1/metrics", secondBody), bucket);
        expect([first.status, second.status]).toStrictEqual([STATUS.ok, STATUS.ok]);
        const rows = yield* usageRows;
        expect(rows).toStrictEqual(TALLIED);
      }),
  );

  it.effect("keeps a body it cannot read without counting it", () =>
    Effect.gen(function* keepsUnreadable() {
      yield* resetUsage;
      const bucket = memoryBucket();
      const response = yield* served(unkeyed("/v1/metrics", "not json"), bucket);
      const rows = yield* usageRows;
      expect([response.status, bucket.keys().length, rows.length]).toStrictEqual([
        STATUS.ok,
        KEPT_ONCE,
        NONE_COUNTED,
      ]);
    }),
  );
});
