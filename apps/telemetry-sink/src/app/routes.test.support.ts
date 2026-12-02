import { makeD1 } from "@masseater.dev/d1-test";
import type { D1 } from "@masseater.dev/d1-test";
import { Array as Arr, Effect, MutableHashMap, Schema, pipe } from "effect";
import { TestClock } from "effect/testing";

import { KeyDigest } from "#/shared/config/index.ts";
import { BatchStore } from "#/shared/lib/batch-store.ts";
import type { Bucket, Limiter } from "#/shared/lib/batch-store.ts";
import { sha256Hex } from "#/shared/lib/digest.ts";

import { routed } from "./routes.ts";

const ORIGIN = "https://telemetry.masseater.dev";
const NOW = Date.parse("2026-12-02T05:00:00Z");

export const KEY = "test-key";

type Database = Effect.Success<D1["database"]>;

const usage = makeD1({
  migrations: new URL("../../drizzle/", import.meta.url).href,
  tables: ["usage_calls"],
});

export const resetUsage = usage.resetDatabase;

const TALLY =
  "SELECT repository, name, SUM(calls) AS calls FROM usage_calls GROUP BY repository, name ORDER BY name";

const tallied = (db: Database): Promise<Readonly<{ results: readonly unknown[] }>> =>
  db.prepare(TALLY).all();

export const usageRows: Effect.Effect<readonly unknown[]> = usage.database.pipe(
  Effect.flatMap((db) => Effect.promise(() => tallied(db))),
  Effect.map(({ results }) => results),
);

const REPOSITORY = "masseater/ecosystems";

const ALPHA_FIRST = 2;
const ALPHA_SECOND = 3;
const NEVER = 0;
const ONCE = 1;

export const FIRST_CALLS = [
  ["alpha", ALPHA_FIRST],
  ["beta", NEVER],
] as const;

export const SECOND_CALLS = [
  ["alpha", ALPHA_SECOND],
  ["gamma", ONCE],
] as const;

export const TALLIED = [
  { repository: REPOSITORY, name: "alpha", calls: ALPHA_FIRST + ALPHA_SECOND },
  { repository: REPOSITORY, name: "beta", calls: NEVER },
  { repository: REPOSITORY, name: "gamma", calls: ONCE },
];

export const KEPT_ONCE = 1;

export const NONE_COUNTED = 0;

const text = (value: string): Readonly<{ stringValue: string }> => ({ stringValue: value });

const attribute = (key: string, value: string): Readonly<{ key: string; value: unknown }> => ({
  key,
  value: text(value),
});

const pointOf = ([name, calls]: readonly [string, number]): unknown => ({
  attributes: [
    attribute("code.library", "@r_masseater/wism"),
    attribute("code.library.version", "0.5.0"),
    attribute("code.export.kind", "rule"),
    attribute("code.export", name),
  ],
  asInt: String(calls),
});

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

export const usageExport = (
  calls: readonly (readonly [string, number])[],
): Effect.Effect<string> => {
  const metric = { name: "code.usage.calls", sum: { dataPoints: pipe(calls, Arr.map(pointOf)) } };
  const resource = {
    attributes: [attribute("service.name", "msch"), attribute("vcs.repository.name", REPOSITORY)],
  };
  const body = { resourceMetrics: [{ resource, scopeMetrics: [{ metrics: [metric] }] }] };
  return encodeJson(body).pipe(Effect.orDie);
};

const OPEN: Limiter = { limit: () => Promise.resolve({ success: true }) };

export const FLOODED: Limiter = { limit: () => Promise.resolve({ success: false }) };

export interface MemoryBucket extends Bucket {
  readonly keys: () => readonly string[];
}

export const memoryBucket = (): MemoryBucket => {
  const kept = MutableHashMap.empty<string, ArrayBuffer>();
  return {
    keys: () => kept.pipe(MutableHashMap.keys, Arr.fromIterable),
    put: (key, value) => Promise.resolve(MutableHashMap.set(kept, key, value)),
  };
};

export const served = Effect.fn("test.served")(function* served(
  request: Request,
  bucket: Bucket,
  limiter: Limiter = OPEN,
) {
  const digest = yield* sha256Hex(new TextEncoder().encode(KEY));
  const DB = yield* usage.database;
  yield* TestClock.setTime(NOW);
  return yield* routed(request).pipe(
    Effect.provideService(BatchStore, {
      DB,
      BUCKET: bucket,
      LIMITER: limiter,
      OTLP_LIMITER: limiter,
    }),
    Effect.provideService(KeyDigest, digest),
  );
});

export const keyed = (path: string, init: RequestInit = {}, key = KEY): Request =>
  new Request(`${ORIGIN}${path}`, { ...init, headers: { authorization: `Bearer ${key}` } });

export const anonymous = (path: string): Request => new Request(`${ORIGIN}${path}`);
