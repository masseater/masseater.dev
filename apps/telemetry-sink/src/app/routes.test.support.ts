import { Array as Arr, Effect, MutableHashMap } from "effect";
import { TestClock } from "effect/testing";

import { KeyDigest } from "#/shared/config/index.ts";
import { BatchStore } from "#/shared/lib/batch-store.ts";
import type { Bucket, DecisionModel, Limiter } from "#/shared/lib/batch-store.ts";
import { sha256Hex } from "#/shared/lib/digest.ts";

import { routed } from "./routes.ts";

const ORIGIN = "https://telemetry.masseater.dev";
const NOW = Date.parse("2026-12-02T05:00:00Z");

export const KEY = "test-key";

const OPEN: Limiter = { limit: () => Promise.resolve({ success: true }) };

export const DECIDED = { model: "clef-flash", answers: { rule: { choice: "no" } } };

export interface RecordedModel extends DecisionModel {
  readonly calls: () => readonly unknown[];
}

export const decisionModel = (): RecordedModel => {
  const seen: unknown[] = [];
  return {
    calls: () => [...seen],
    run: (model, input): ReturnType<DecisionModel["run"]> => {
      seen.push({ model, input });
      return Promise.resolve(DECIDED);
    },
  };
};

export interface Bindings {
  readonly limiter?: Limiter;
  readonly ai?: DecisionModel;
}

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
  { limiter = OPEN, ai = decisionModel() }: Bindings = {},
) {
  const digest = yield* sha256Hex(new TextEncoder().encode(KEY));
  yield* TestClock.setTime(NOW);
  return yield* routed(request).pipe(
    Effect.provideService(BatchStore, {
      AI: ai,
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
