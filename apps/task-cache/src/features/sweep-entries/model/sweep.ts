import { Array as Arr, Effect, pipe } from "effect";

import { Limits, SECONDS_PER_DAY } from "#/shared/config/index.ts";
import {
  REMOVED_AT_ONCE,
  oldest,
  olderThan,
  remove,
  sizeOf,
  storedBytes,
} from "#/shared/entry/index.ts";
import type { Sized } from "#/shared/entry/index.ts";
import { nowSeconds } from "#/shared/lib/clock.ts";
import { forgetPastDays } from "#/shared/spending/index.ts";

/** @hime5 task-cache.sweep.nothing */
const NOTHING = 0;

/** @hime5 task-cache.sweep.extra-rounds */
const EXTRA_ROUNDS = 20;

/** @hime5 task-cache.sweep.no-entries */
const NO_ENTRIES: readonly Sized[] = [];

const leading = (candidates: readonly Sized[], surplus: number): readonly Sized[] => {
  const freedBefore = Arr.scan(candidates, NOTHING, (bytes, entry) => bytes + sizeOf(entry));
  return pipe(
    Arr.zip(candidates, freedBefore),
    Arr.takeWhile(([, freed]) => freed < surplus),
    Arr.map(([entry]) => entry),
  );
};

/** @hime5 task-cache.sweep.over-budget */
const overBudget = Effect.gen(function* overBudget() {
  const limits = yield* Limits;
  const total = yield* storedBytes;
  if (total <= limits.storedBytes) {
    return NO_ENTRIES;
  }
  const candidates = yield* oldest;
  return leading(candidates, total - limits.storedBytes);
});

/** @hime5 task-cache.sweep.sweep-once */
const sweepOnce = Effect.gen(function* sweepOnce() {
  const { retentionDays } = yield* Limits;
  const now = yield* nowSeconds;
  const expired = yield* olderThan(now - retentionDays * SECONDS_PER_DAY);
  yield* remove(expired);
  const surplus = yield* overBudget;
  yield* remove(surplus);
  return expired.length + surplus.length;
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
