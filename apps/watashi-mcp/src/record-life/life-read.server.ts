import { Array as Arr, Effect, Option, pipe } from "effect";

import type { StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { termsOf } from "#/db/index.server.ts";
import { SCAN_LIMIT, findRecord, scanCapped } from "#/life-record/index.server.ts";
import type { RecordScan } from "#/life-record/index.server.ts";
import {
  lifeKeyOf,
  defaultOrder,
  factFilter,
  filtersOf,
  matchesAll,
  ordered,
  projected,
  DEFAULT_PERIODS,
  DEFAULT_READ_LIMIT,
  itemOf,
  dayBound,
  todayJst,
  READ_RECORD,
} from "#/life-record/index.ts";
import type { Body, Entry, LifeReadValue } from "#/life-record/index.ts";

import { extrasOf } from "./life-read-extras.server.ts";

type LifeRecordName = Entry["row"]["record"];

const DEFAULT_RECORDS: readonly LifeRecordName[] = [
  READ_RECORD.lifeEvent,
  READ_RECORD.profileFact,
  READ_RECORD.ownerReflection,
];

/** @hime5 watashi-mcp.life-read.server.no-query */
const NO_QUERY = "";

const singleRecord = (input: LifeReadValue): Option.Option<LifeRecordName> =>
  pipe(
    Option.fromUndefinedOr(input.record),
    Option.filter((record): record is LifeRecordName => record !== READ_RECORD.digest),
  );

const scanOf = (input: LifeReadValue): RecordScan => ({
  records: Option.match(singleRecord(input), {
    onNone: () => DEFAULT_RECORDS,
    onSome: (record) => [record],
  }),
  from: dayBound("start")(input.from),
  to: dayBound("end")(input.to),
  terms: termsOf(input.query ?? NO_QUERY),
  limit: SCAN_LIMIT,
});

const keptOf =
  (input: LifeReadValue, today: string) =>
  (entries: readonly Entry[]): readonly Entry[] => {
    const view = {
      asOf: dayBound("start")(input.asOf),
      withHistory: input.withHistory ?? false,
      today,
    };
    const filters = [...filtersOf(input), factFilter(view)];
    return pipe(entries, Arr.filter(matchesAll(filters)));
  };

const pageOf =
  (input: LifeReadValue, terms: readonly string[]) =>
  (kept: readonly Entry[]): readonly Entry[] => {
    const order = input.order ?? defaultOrder(terms);
    return pipe(ordered({ order, terms })(kept), Arr.take(input.limit ?? DEFAULT_READ_LIMIT));
  };

const projectedItems =
  (input: LifeReadValue) =>
  (items: readonly Body[]): readonly Body[] =>
    pipe(
      Option.fromUndefinedOr(input.fields),
      Option.match({
        onNone: () => items,
        onSome: (fields) => pipe(items, Arr.map(projected(fields))),
      }),
    );

/** @hime5 watashi-mcp.record-life.life-read.page */
export type LifePage = Readonly<{ total: number; items: readonly Body[] }>;

const readList = (
  input: LifeReadValue,
): ((today: string) => Effect.Effect<LifePage, StoreFailure, Database>) =>
  Effect.fn(function* readLifeRecords(
    today: string,
  ): Effect.fn.Return<LifePage, StoreFailure, Database> {
    const scan = scanOf(input);
    const scanned = yield* scanCapped(scan);
    const kept = keptOf(input, today)(scanned.entries);
    const page = pageOf(input, scan.terms)(kept);
    const extras = yield* extrasOf({
      record: singleRecord(input),
      about: Option.fromUndefinedOr(input.about),
      periods: input.periods ?? DEFAULT_PERIODS,
      page,
      kept,
      today,
    });
    const items = projectedItems(input)(extras.items);
    return { total: Arr.length(kept), items, ...extras.summary, ...scanned.limited };
  });

const readOne =
  (today: string) =>
  (ref: string): Effect.Effect<LifePage, StoreFailure, Database> =>
    lifeKeyOf(ref).pipe(
      Effect.flatMap(findRecord),
      Effect.map((entry) => ({ total: 1, items: [itemOf(today)(entry)] })),
    );

export const lifeRead = (input: LifeReadValue): Effect.Effect<LifePage, StoreFailure, Database> =>
  todayJst.pipe(
    Effect.flatMap((today) =>
      Option.match(Option.fromUndefinedOr(input.ref), {
        onNone: () => readList(input)(today),
        onSome: readOne(today),
      }),
    ),
  );
