import { eq, lt, max, min } from "drizzle-orm";
import { Array as Arr, DateTime, Effect, Option } from "effect";

import { Limits } from "#/shared/config/index.ts";
import { queried } from "#/shared/lib/cache-store.ts";
import type { CacheStore } from "#/shared/lib/cache-store.ts";
import type { StoreFailed } from "#/shared/lib/store-failed.ts";
import { objectReads, uploads } from "#/shared/spending/model/spending.table.ts";

/** @hime5 task-cache.spending.ledgers */
const LEDGERS = { objectReads, uploads } as const;

/** @hime5 task-cache.spending.once */
const ONCE = 1;

/** @hime5 task-cache.spending.today */
const today = DateTime.now.pipe(Effect.map(DateTime.formatIsoDateUtc));

type Kind = keyof typeof LEDGERS;

/** @hime5 task-cache.spending.nothing */
const NOTHING = 0;

const edgeId = Effect.fn("spending.edgeId")(function* edgeId(
  kind: Kind,
  day: string,
  edge: typeof min,
) {
  const ledger = LEDGERS[kind];
  const rows = yield* queried((db) =>
    db
      .select({ id: edge(ledger.id) })
      .from(ledger)
      .where(eq(ledger.day, day)),
  );
  return Option.flatMapNullishOr(Arr.head(rows), (row) => row.id);
});

const spentBy = Effect.fn("spending.spentBy")(function* spentBy(kind: Kind, day: string) {
  const first = yield* edgeId(kind, day, min);
  const newest = yield* edgeId(kind, day, max);
  return Option.match(Option.all({ newest, first }), {
    onNone: () => NOTHING,
    onSome: (ids) => ids.newest - ids.first + ONCE,
  });
});

const spentToday = Effect.fn("spending.spentToday")(function* spentToday(
  kind: Kind,
  count: number,
  limit: number,
) {
  const day = yield* today;
  const before = yield* spentBy(kind, day);
  if (before + count > limit) {
    return false;
  }
  yield* queried((db) => db.insert(LEDGERS[kind]).values(Arr.replicate({ day }, count)));
  const spent = yield* spentBy(kind, day);
  return spent <= limit;
});

/** @hime5 task-cache.spending.spend-upload */
export const spendUpload: Effect.Effect<boolean, StoreFailed, CacheStore> = Effect.gen(
  function* spendOneUpload() {
    const { uploadsPerDay } = yield* Limits;
    return yield* spentToday("uploads", ONCE, uploadsPerDay);
  },
);

export const spendObjectReads = (count: number): Effect.Effect<boolean, StoreFailed, CacheStore> =>
  Effect.gen(function* spendReads() {
    const { objectReadsPerDay } = yield* Limits;
    return yield* spentToday("objectReads", count, objectReadsPerDay);
  });

/** @hime5 task-cache.spending.forget-past-days */
export const forgetPastDays = Effect.gen(function* forgetPastDays() {
  const day = yield* today;
  yield* queried((db) => db.delete(uploads).where(lt(uploads.day, day)));
  yield* queried((db) => db.delete(objectReads).where(lt(objectReads.day, day)));
});
