import { and, desc, eq, gte, inArray, like, lte, or } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { Array as Arr, Effect, Option, Schema, pipe } from "effect";

import { RecordNotFound } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { anyTermMatches, firstRow, query } from "#/db/index.server.ts";
import { lifeRecord, NOT_RETRACTED } from "#/db/index.ts";
import type { LifeRecordName, LifeRow, StorageFailed } from "#/db/index.ts";

import { NO_TEXT, refOf } from "./life-record.ts";
import type { Body } from "./life-record.ts";

/** @hime5 watashi-mcp.life-record.life-store.life-entry */
export type LifeEntry = Readonly<{ row: LifeRow; body: Body }>;

/** @hime5 watashi-mcp.life-record.life-store.record-scan */
export type RecordScan = Readonly<{
  records: readonly LifeRecordName[];
  from: Option.Option<string>;
  to: Option.Option<string>;
  terms: readonly string[];
  limit: number;
}>;

/** @hime5 watashi-mcp.life-record.life-store.label-key */
export type LabelKey = Readonly<{ record: LifeRecordName; label: string }>;

/** @hime5 watashi-mcp.life-record.life-store.open-span */
export type OpenSpan = Readonly<{ about: string; startedBy: string }>;

/** @hime5 watashi-mcp.life-record.life-store.newest */
export type Newest = LabelKey & Readonly<{ open?: OpenSpan }>;

/** @hime5 watashi-mcp.life-record.life-store.wanted */
type Wanted = Omit<RecordScan, "limit"> & Readonly<{ label: Option.Option<string> }>;

/** @hime5 watashi-mcp.life-record.life-store.page */
type Page = Readonly<{ wanted: Wanted; limit: number; offset: number }>;

/** @hime5 watashi-mcp.life-record.life-store.scan-notice */
type ScanNotice = Readonly<{ type: string; note: string }>;

/** @hime5 watashi-mcp.life-record.life-store.limited */
export type Limited = Readonly<{ notices?: readonly ScanNotice[] }>;

/** @hime5 watashi-mcp.life-record.life-store.capped-scan */
export type CappedScan = Readonly<{ entries: readonly LifeEntry[]; limited: Limited }>;

/** @hime5 watashi-mcp.life-record.life-store.id-key */
export type IdKey = Readonly<{ record: LifeRecordName; id: number }>;

/** @hime5 watashi-mcp.life-store.server.scan-limit */
export const SCAN_LIMIT = 5000;

/** @hime5 watashi-mcp.life-store.server.one-row */
const ONE_ROW = 1;

/** @hime5 watashi-mcp.life-store.server.no-offset */
const NO_OFFSET = 0;

const decodeBody = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)),
);

const entryOf = (row: LifeRow): Effect.Effect<LifeEntry> =>
  decodeBody(row.body).pipe(
    Effect.orDie,
    Effect.map((body) => ({ row, body })),
  );

const entriesOf = (rows: readonly LifeRow[]): Effect.Effect<readonly LifeEntry[]> =>
  Effect.forEach(rows, entryOf, { concurrency: 1 });

/** @hime5 watashi-mcp.life-store.server.not-retracted */
const notRetracted = eq(lifeRecord.retractedAt, NOT_RETRACTED);

const endsAfter = (from: string): Option.Option<SQL> =>
  Option.fromUndefinedOr(or(eq(lifeRecord.dayEnd, NO_TEXT), gte(lifeRecord.dayEnd, from)));

const startsBefore = (to: string): Option.Option<SQL> =>
  Option.fromUndefinedOr(or(eq(lifeRecord.dayStart, NO_TEXT), lte(lifeRecord.dayStart, to)));

const termCondition = (terms: readonly string[]): Option.Option<SQL> =>
  anyTermMatches((pattern) => [like(lifeRecord.searchKey, pattern)])(terms);

const conditionsOf = ({
  records,
  from,
  to,
  terms,
  label,
}: Wanted): readonly (SQL | undefined)[] => [
  notRetracted,
  inArray(lifeRecord.record, [...records]),
  ...pipe(from, Option.flatMap(endsAfter), Option.toArray),
  ...pipe(to, Option.flatMap(startsBefore), Option.toArray),
  ...Option.toArray(termCondition(terms)),
  ...pipe(
    label,
    Option.map((value) => eq(lifeRecord.label, value)),
    Option.toArray,
  ),
];

const anyLabel = (scan: RecordScan): Wanted => ({ ...scan, label: Option.none() });

const wholeOf = (records: readonly LifeRecordName[], label: Option.Option<string>): Wanted => ({
  records,
  from: Option.none(),
  to: Option.none(),
  terms: [],
  label,
});

const pageOf = ({
  wanted,
  limit,
  offset,
}: Page): Effect.Effect<readonly LifeRow[], StorageFailed, Database> =>
  query((db) =>
    db
      .select()
      .from(lifeRecord)
      .where(and(...conditionsOf(wanted)))
      .orderBy(desc(lifeRecord.dayEnd), desc(lifeRecord.id))
      .limit(limit)
      .offset(offset),
  );

const rowsFrom = (
  wanted: Wanted,
  offset: number,
): Effect.Effect<readonly LifeRow[], StorageFailed, Database> =>
  pageOf({ wanted, limit: SCAN_LIMIT, offset }).pipe(
    Effect.filterOrElse(
      (rows) => rows.length < SCAN_LIMIT,
      (rows) =>
        rowsFrom(wanted, offset + SCAN_LIMIT).pipe(Effect.map((rest) => [...rows, ...rest])),
    ),
  );

const everyEntry = (wanted: Wanted): Effect.Effect<readonly LifeEntry[], StorageFailed, Database> =>
  rowsFrom(wanted, NO_OFFSET).pipe(Effect.flatMap(entriesOf));

export const scanRecords = (
  scan: RecordScan,
): Effect.Effect<readonly LifeEntry[], StorageFailed, Database> =>
  pageOf({
    wanted: anyLabel(scan),
    limit: Math.min(scan.limit, SCAN_LIMIT),
    offset: NO_OFFSET,
  }).pipe(Effect.flatMap(entriesOf));

const limitedOf = (limit: number, found: number): Limited => {
  if (found > limit) {
    return {
      notices: [
        {
          type: "scan_limit",
          note: `Only the newest ${limit} matching records were read, so older ones are missing from the result. Narrow the search to reach them.`,
        },
      ],
    };
  }
  return {};
};

export const scanCapped = (scan: RecordScan): Effect.Effect<CappedScan, StorageFailed, Database> =>
  pageOf({ wanted: anyLabel(scan), limit: scan.limit + ONE_ROW, offset: NO_OFFSET }).pipe(
    Effect.flatMap((rows) =>
      entriesOf(Arr.take(rows, scan.limit)).pipe(
        Effect.map((entries) => ({ entries, limited: limitedOf(scan.limit, rows.length) })),
      ),
    ),
  );

export const findRecord = ({
  record,
  id,
}: IdKey): Effect.Effect<LifeEntry, RecordNotFound | StorageFailed, Database> =>
  query((db) =>
    db
      .select()
      .from(lifeRecord)
      .where(and(eq(lifeRecord.record, record), eq(lifeRecord.id, id))),
  ).pipe(
    Effect.flatMap(firstRow(() => RecordNotFound.make({ ref: refOf({ record, id }) }))),
    Effect.flatMap(entryOf),
  );

const spanConditions = ({ about, startedBy }: OpenSpan): readonly (SQL | undefined)[] => [
  eq(lifeRecord.about, about),
  eq(lifeRecord.dayEnd, NO_TEXT),
  lte(lifeRecord.dayStart, startedBy),
];

const noConditions = (): readonly (SQL | undefined)[] => [];

export const findNewest = ({
  record,
  label,
  open,
}: Newest): Effect.Effect<Option.Option<LifeEntry>, StorageFailed, Database> => {
  const span = pipe(
    Option.fromUndefinedOr(open),
    Option.map(spanConditions),
    Option.getOrElse(noConditions),
  );
  const matches = and(
    notRetracted,
    eq(lifeRecord.record, record),
    eq(lifeRecord.label, label),
    ...span,
  );
  return query((db) =>
    db.select().from(lifeRecord).where(matches).orderBy(desc(lifeRecord.id)).limit(ONE_ROW),
  ).pipe(Effect.flatMap(entriesOf), Effect.map(Arr.head));
};

export const scanAll = (
  records: readonly LifeRecordName[],
): Effect.Effect<readonly LifeEntry[], StorageFailed, Database> =>
  everyEntry(wholeOf(records, Option.none()));

export const scanLabel = ({
  record,
  label,
}: LabelKey): Effect.Effect<readonly LifeEntry[], StorageFailed, Database> =>
  everyEntry(wholeOf([record], Option.some(label)));
