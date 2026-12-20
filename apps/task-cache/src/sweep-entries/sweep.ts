import { Array as Arr, Effect, Number as Num, pipe } from "effect";

import type { CacheStore } from "#/cache-store.ts";
import { nowSeconds } from "#/clock.ts";
import { Limits, SECONDS_PER_DAY } from "#/config/index.ts";
import type { LimitValues } from "#/config/index.ts";
import {
  REMOVED_AT_ONCE,
  inlineBytes,
  inlineBytesOf,
  objectBytes,
  objectBytesOf,
  olderThan,
  oldestInObjects,
  oldestInline,
  remove,
} from "#/entry/index.ts";
import type { Sized } from "#/entry/index.ts";
import { forgetPastDays } from "#/spending/index.ts";
import type { StoreFailed } from "#/store-failed.ts";

/** @hime5 task-cache.sweep.nothing */
const NOTHING = 0;

/** @hime5 task-cache.sweep.extra-rounds */
const EXTRA_ROUNDS = 20;

/** @hime5 task-cache.sweep.no-entries */
const NO_ENTRIES: readonly Sized[] = [];

/** @hime5 task-cache.sweep.budget */
interface Budget {
  readonly cap: number;
  readonly stored: Effect.Effect<number, StoreFailed, CacheStore>;
  readonly oldest: Effect.Effect<readonly Sized[], StoreFailed, CacheStore>;
  readonly freedBy: (entry: Sized) => number;
}

const budgetsOf = (limits: LimitValues): readonly Budget[] => [
  {
    cap: limits.objectBytes,
    stored: objectBytes(limits.inlineValueBytes),
    oldest: oldestInObjects,
    freedBy: objectBytesOf,
  },
  {
    cap: limits.inlineBytes,
    stored: inlineBytes(limits.inlineValueBytes),
    oldest: oldestInline,
    freedBy: inlineBytesOf,
  },
];

const leading = (
  candidates: readonly Sized[],
  surplus: number,
  freedBy: Budget["freedBy"],
): readonly Sized[] => {
  const freedBefore = Arr.scan(candidates, NOTHING, (bytes, entry) => bytes + freedBy(entry));
  return pipe(
    Arr.zip(candidates, freedBefore),
    Arr.takeWhile(([, freed]) => freed < surplus),
    Arr.map(([entry]) => entry),
  );
};

const surplusOf = Effect.fn(function* surplusOf(budget: Budget) {
  const total = yield* budget.stored;
  if (total <= budget.cap) {
    return NO_ENTRIES;
  }
  const candidates = yield* budget.oldest;
  return leading(candidates, total - budget.cap, budget.freedBy);
});

const trimmed = Effect.fn(function* trimmed(budget: Budget) {
  const surplus = yield* surplusOf(budget);
  yield* remove(surplus);
  return surplus.length;
});

/** @hime5 task-cache.sweep.sweep-once */
const sweepOnce = Effect.gen(function* sweepOnce() {
  const limits = yield* Limits;
  const now = yield* nowSeconds;
  const expired = yield* olderThan(now - limits.retentionDays * SECONDS_PER_DAY);
  yield* remove(expired);
  const trimmedCounts = yield* Effect.forEach(budgetsOf(limits), trimmed, { concurrency: 1 });
  return expired.length + Num.sumAll(trimmedCounts);
});

/** @hime5 task-cache.sweep.sweep */
export const sweep = Effect.gen(function* sweep() {
  yield* forgetPastDays;
  const removed = yield* Effect.repeat(sweepOnce, {
    times: EXTRA_ROUNDS,
    while: (count) => count >= REMOVED_AT_ONCE,
  });
  yield* Effect.logInfo("cache.swept").pipe(Effect.annotateLogs({ removed }));
});
