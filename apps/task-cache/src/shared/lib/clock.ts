import { DateTime, Effect } from "effect";

/** @hime5 task-cache.clock.millis-per-second */
const MILLIS_PER_SECOND = 1000;

/** @hime5 task-cache.clock.now-seconds */
export const nowSeconds: Effect.Effect<number> = DateTime.now.pipe(
  Effect.map((now) => Math.floor(DateTime.toEpochMillis(now) / MILLIS_PER_SECOND)),
);
