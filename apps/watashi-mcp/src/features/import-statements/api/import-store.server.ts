import { and, count, eq, inArray, isNull } from "drizzle-orm";
import { Array as Arr, Clock, Effect, Option, pipe } from "effect";
import { SecureRandom } from "effect/crypto";

import { InvalidRecord } from "#/shared/api/index.ts";
import type { Database } from "#/shared/db/index.server.ts";
import { query } from "#/shared/db/index.server.ts";
import { accountNamed, userRules, runAll } from "#/shared/ledger/index.server.ts";
import type { Failure } from "#/shared/ledger/index.server.ts";
import { CATEGORY, fingerprints, imports, transactions } from "#/shared/ledger/index.ts";

import { ROWS_PER_INSERT, insertsOf, rowOf } from "./import-rows.server.ts";
import type { ImportRequest, NewRow, Prepared } from "./import-rows.server.ts";

/** @hime5 watashi-mcp.import-store.server.nothing */
const NOTHING = 0;

/** @hime5 watashi-mcp.import-store.server.max-statements */
const MAX_STATEMENTS = 900;

/** @hime5 watashi-mcp.import-store.server.max-rows */
const MAX_ROWS = ROWS_PER_INSERT * MAX_STATEMENTS;

const withinLimit = (size: number): Effect.Effect<number, InvalidRecord> =>
  Effect.filterOrFail(
    Effect.succeed(size),
    (rows) => rows <= MAX_ROWS,
    (rows) =>
      InvalidRecord.make({
        message: `${rows} 行は 1 回では取り込めません。${MAX_ROWS} 行以下に分けて送る`,
      }),
  );

const insertAll = Effect.fn("insertAll")(function* insertAll(
  prepared: Prepared,
  rows: readonly NewRow[],
) {
  const createdAt = yield* Clock.currentTimeMillis;
  const { importId, request } = prepared;
  yield* runAll((db) => [
    db
      .insert(imports)
      .values({ id: importId, accountId: request.accountId, source: request.source, createdAt }),
    ...insertsOf(rows)(db),
  ]);
  const [counted] = yield* query((db) =>
    db.select({ added: count() }).from(transactions).where(eq(transactions.importId, importId)),
  );
  return pipe(
    Option.fromUndefinedOr(counted),
    Option.match({ onNone: () => NOTHING, onSome: ({ added }) => added }),
  );
});

const dropEmptyImport = (importId: string, added: number): Effect.Effect<void, Failure, Database> =>
  Effect.when(
    query((db) => db.delete(imports).where(eq(imports.id, importId))),
    Effect.succeed(added === NOTHING),
  ).pipe(Effect.asVoid);

/** @internal */
export const importEntries = Effect.fn("importEntries")(function* importEntries(
  request: ImportRequest,
) {
  yield* accountNamed(request.accountId);
  yield* withinLimit(request.entries.length);
  const prints = yield* fingerprints({ accountId: request.accountId, entries: request.entries });
  const random = yield* SecureRandom.SecureRandom;
  const importId = yield* random.uuidV4();
  const rules = yield* userRules;
  const rows = pipe(Arr.zip(request.entries, prints), Arr.map(rowOf({ importId, rules, request })));
  const added = yield* insertAll({ importId, rules, request }, rows);
  yield* dropEmptyImport(importId, added);
  return {
    importId: Option.getOrNull(Option.liftPredicate(importId, () => added > NOTHING)),
    added,
    duplicates: rows.length - added,
  };
});

/** @hime5 watashi-mcp.import-store.server.unmatched-limit */
const UNMATCHED_LIMIT = 50;

/** @internal */
export const unmatchedIn = (
  importId: string,
): Effect.Effect<
  readonly Readonly<{ id: number; date: string; amount: number; description: string }>[],
  Failure,
  Database
> =>
  query((db) =>
    db
      .select({
        id: transactions.id,
        date: transactions.date,
        amount: transactions.amount,
        description: transactions.description,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.importId, importId),
          inArray(transactions.category, [CATEGORY.otherIncome, CATEGORY.otherExpense]),
          isNull(transactions.label),
        ),
      )
      .limit(UNMATCHED_LIMIT),
  );
