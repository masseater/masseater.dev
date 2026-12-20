import { and, eq, lt } from "drizzle-orm";
import { Array as Arr, DateTime, Effect, Option, Random, pipe } from "effect";

import { queried } from "#/cache-store.ts";
import type { CacheStore } from "#/cache-store.ts";
import { Limits } from "#/config/index.ts";
import { spending } from "#/spending/spending.table.ts";
import type { StoreFailed } from "#/store-failed.ts";

/** @hime5 task-cache.spending.kinds */
const KINDS = { uploads: "uploads", objectReads: "object_reads", requests: "requests" } as const;

/** @hime5 task-cache.spending.once */
const ONCE = 1;

/** @hime5 task-cache.spending.nothing */
const NOTHING = 0;

/** @hime5 task-cache.spending.attempts */
const ATTEMPTS = 16;

/** @hime5 task-cache.spending.contended */
const CONTENDED = "contended";

/** @hime5 task-cache.spending.granted */
const GRANTED = "granted";

/** @hime5 task-cache.spending.denied */
const DENIED = "denied";

/** @hime5 task-cache.spending.today */
const today = DateTime.now.pipe(Effect.map(DateTime.formatIsoDateUtc));

/** @hime5 task-cache.spending.request-shards */
const REQUEST_SHARDS = 16;

/** @hime5 task-cache.spending.spend */
interface Spend {
  readonly kind: string;
  readonly count: number;
  readonly limit: number;
}

const usedOn = Effect.fn(function* usedOn(day: string, kind: string) {
  const rows = yield* queried((db) =>
    db
      .select({ used: spending.used })
      .from(spending)
      .where(and(eq(spending.day, day), eq(spending.kind, kind))),
  );
  return pipe(Arr.head(rows), Option.match({ onNone: () => NOTHING, onSome: ({ used }) => used }));
});

const attempt = Effect.fn(function* attempt({ kind, count, limit }: Spend) {
  const day = yield* today;
  const before = yield* usedOn(day, kind);
  const after = before + count;
  if (after > limit) {
    return DENIED;
  }
  const written = yield* queried((db) =>
    db
      .insert(spending)
      .values({ day, kind, used: after })
      .onConflictDoUpdate({
        target: [spending.day, spending.kind],
        set: { used: after },
        setWhere: eq(spending.used, before),
      })
      .returning({ used: spending.used }),
  );
  if (Arr.isReadonlyArrayNonEmpty(written)) {
    return GRANTED;
  }
  return CONTENDED;
});

const spent = (spend: Spend): Effect.Effect<boolean, StoreFailed, CacheStore> =>
  attempt(spend).pipe(
    Effect.repeat({ until: (verdict) => verdict !== CONTENDED, times: ATTEMPTS - ONCE }),
    Effect.map((verdict) => verdict === GRANTED),
  );

/** @hime5 task-cache.spending.spend-upload */
export const spendUpload: Effect.Effect<boolean, StoreFailed, CacheStore> = Effect.gen(
  function* spendOneUpload() {
    const { uploadsPerDay } = yield* Limits;
    return yield* spent({ kind: KINDS.uploads, count: ONCE, limit: uploadsPerDay });
  },
);

export const spendObjectReads = (count: number): Effect.Effect<boolean, StoreFailed, CacheStore> =>
  Effect.gen(function* spendReads() {
    const { objectReadsPerDay } = yield* Limits;
    return yield* spent({ kind: KINDS.objectReads, count, limit: objectReadsPerDay });
  });

/** @hime5 task-cache.spending.spend-request */
export const spendRequest: Effect.Effect<boolean, StoreFailed, CacheStore> = Effect.gen(
  function* spendOneRequest() {
    const { requestsPerDay } = yield* Limits;
    const shard = yield* Random.nextIntBetween(NOTHING, REQUEST_SHARDS, { halfOpen: true });
    return yield* spent({
      kind: `${KINDS.requests}:${String(shard)}`,
      count: ONCE,
      limit: Math.floor(requestsPerDay / REQUEST_SHARDS),
    });
  },
);

/** @hime5 task-cache.spending.forget-past-days */
export const forgetPastDays = Effect.gen(function* forgetPastDays() {
  const day = yield* today;
  yield* queried((db) => db.delete(spending).where(lt(spending.day, day)));
});
