import { Array as Arr, Effect, Option, Order, String as Str, pipe } from "effect";

import { SCAN_LIMIT, findRecord, scanCapped } from "#/entities/life-record/index.server.ts";
import {
  dayBound,
  factFilter,
  itemOf,
  lifeKeyOf,
  refOf,
  scoreText,
  todayJst,
} from "#/entities/life-record/index.ts";
import type { Body, Entry, LifeRecallValue } from "#/entities/life-record/index.ts";
import type { StoreFailure } from "#/shared/api/index.ts";
import type { Database } from "#/shared/db/index.server.ts";
import { termsOf } from "#/shared/db/index.server.ts";
import { LIFE_RECORDS } from "#/shared/db/index.ts";

const RECALLED = pipe(
  LIFE_RECORDS,
  Arr.filter((record) => record !== "event_kind" && record !== "metric_definition"),
);

const RECALL_LIMIT = 20;

const SUMMARY_LENGTH = 160;

const FIRST = 0;

const REF = /^[a-z_]+:\d+$/u;

const BLANKS = /\s+/gu;

const summaryOf = (entry: Entry): string =>
  pipe(entry.row.searchText, Str.replaceAll(BLANKS, " "), Str.slice(FIRST, SUMMARY_LENGTH));

const hitOf = (entry: Entry): Body => ({
  ref: refOf(entry.row),
  record: entry.row.record,
  summary: summaryOf(entry),
});

const scoreOf =
  (terms: readonly string[]) =>
  (entry: Entry): number =>
    scoreText(terms)(entry.row.searchText);

const readOne = (ref: string, today: string): Effect.Effect<Body, StoreFailure, Database> =>
  lifeKeyOf(ref).pipe(
    Effect.flatMap(findRecord),
    Effect.map((entry) => ({
      total: 1,
      items: [{ ...hitOf(entry), detail: itemOf(today)(entry) }],
    })),
  );

const search = (
  input: LifeRecallValue,
  today: string,
): Effect.Effect<Body, StoreFailure, Database> =>
  Effect.gen(function* recallRecords() {
    const terms = termsOf(input.question);
    const scanned = yield* scanCapped({
      records: RECALLED,
      from: dayBound("start")(input.from),
      to: dayBound("end")(input.to),
      terms,
      limit: SCAN_LIMIT,
    });
    const current = factFilter({ asOf: Option.none(), withHistory: false, today });
    const kept = pipe(scanned.entries, Arr.filter(current));
    const ranked = pipe(
      kept,
      Arr.sortWith(scoreOf(terms), Order.flip(Order.Number)),
      Arr.take(RECALL_LIMIT),
    );
    return { total: Arr.length(kept), items: pipe(ranked, Arr.map(hitOf)), ...scanned.limited };
  });

export const lifeRecall = (input: LifeRecallValue): Effect.Effect<Body, StoreFailure, Database> =>
  todayJst.pipe(
    Effect.flatMap((today) => {
      if (REF.test(input.question)) {
        return readOne(input.question, today);
      }
      return search(input, today);
    }),
  );
