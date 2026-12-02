import { eq, lt, max, min } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { usageCalls } from "#/entities/usage/model/usage.table.ts";
import { storeFailed } from "#/shared/lib/store-failed.ts";
import type { StoreFailed } from "#/shared/lib/store-failed.ts";

const COLUMNS = 7;
const BOUND_PARAMETERS = 100;
const ROWS_PER_STATEMENT = Math.floor(BOUND_PARAMETERS / COLUMNS);
const NOTHING = 0;
const ONCE = 1;

export interface UsageCount {
  readonly day: string;
  readonly repository: string;
  readonly library: string;
  readonly version: string;
  readonly kind: string;
  readonly name: string;
  readonly calls: number;
}

const attempt = <Found>(query: () => Promise<Found>): Effect.Effect<Found, StoreFailed> =>
  Effect.tryPromise({ try: query, catch: storeFailed });

const edgeId = (
  db: DrizzleD1Database,
  day: string,
  edge: typeof min,
): Effect.Effect<Option.Option<number>, StoreFailed> =>
  attempt(() =>
    db
      .select({ id: edge(usageCalls.id) })
      .from(usageCalls)
      .where(eq(usageCalls.day, day)),
  ).pipe(Effect.map((rows) => Option.flatMapNullishOr(Arr.head(rows), (row) => row.id)));

export const rowsOn = Effect.fn("usage.rowsOn")(function* rowsOn(
  db: DrizzleD1Database,
  day: string,
) {
  const first = yield* edgeId(db, day, min);
  const newest = yield* edgeId(db, day, max);
  return Option.match(Option.all({ first, newest }), {
    onNone: () => NOTHING,
    onSome: (ids) => ids.newest - ids.first + ONCE,
  });
});

export const keptCounts = (
  db: DrizzleD1Database,
  counts: Arr.NonEmptyReadonlyArray<UsageCount>,
): Effect.Effect<void, StoreFailed> =>
  pipe(
    counts,
    Arr.chunksOf(ROWS_PER_STATEMENT),
    Arr.map((chunk) => db.insert(usageCalls).values([...chunk])),
    (statements) => attempt(() => db.batch(statements)),
    Effect.asVoid,
  );

export const forgetBefore = (
  db: DrizzleD1Database,
  day: string,
): Effect.Effect<void, StoreFailed> =>
  attempt(() => db.delete(usageCalls).where(lt(usageCalls.day, day))).pipe(Effect.asVoid);
