import { drizzle } from "drizzle-orm/d1";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { Array as Arr, DateTime, Effect, Result } from "effect";

import { forgetBefore, keptCounts, rowsOn } from "#/entities/usage/index.ts";
import type { UsageCount } from "#/entities/usage/index.ts";
import { usageCountsOf } from "#/features/tally-usage/model/points.ts";
import { LIMITS } from "#/shared/config/index.ts";
import { BatchStore } from "#/shared/lib/batch-store.ts";

const dayOf = (time: DateTime.Utc): string => DateTime.formatIsoDateUtc(time);

const kept = Effect.fn("tallyUsage.kept")(function* kept(
  db: DrizzleD1Database,
  counts: Arr.NonEmptyReadonlyArray<UsageCount>,
) {
  const { day } = Arr.headNonEmpty(counts);
  const spent = yield* rowsOn(db, day);
  if (spent + counts.length > LIMITS.usageRowsPerDay) {
    return yield* Effect.logWarning("telemetry.usage_over_daily_rows", spent);
  }
  return yield* keptCounts(db, counts);
});

const counted = Effect.fn("tallyUsage.counted")(function* counted(text: string) {
  const now = yield* DateTime.now;
  const counts = usageCountsOf(dayOf(now))(text);
  if (!Arr.isReadonlyArrayNonEmpty(counts) || counts.length > LIMITS.usagePointsPerRequest) {
    return yield* Effect.logDebug("telemetry.usage_skipped", counts.length);
  }
  const { DB } = yield* BatchStore;
  const db = drizzle(DB);
  yield* kept(db, counts);
  const oldest = DateTime.subtract(now, { days: LIMITS.retentionDays });
  return yield* forgetBefore(db, dayOf(oldest));
});

export type Readable = Readonly<{ text: () => Promise<string> }>;

export const tallyUsage = Effect.fn("tallyUsage")(function* tallyUsage(body: Readable) {
  const text = yield* Effect.promise(() => body.text());
  const tallied = yield* Effect.result(counted(text));
  if (Result.isFailure(tallied)) {
    yield* Effect.logWarning("telemetry.usage_tally_failed", tallied.failure);
  }
});
