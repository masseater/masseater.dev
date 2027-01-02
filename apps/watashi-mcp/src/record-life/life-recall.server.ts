import { Array as Arr, Effect, Option, Order, String as Str, pipe } from "effect";

import type { StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { termsOf } from "#/db/index.server.ts";
import { LIFE_RECORDS } from "#/db/index.ts";
import type { LifeRecordName } from "#/db/index.ts";
import { SCAN_LIMIT, findRecord, scanCapped } from "#/life-record/index.server.ts";
import type { Limited } from "#/life-record/index.server.ts";
import {
  dayBound,
  factFilter,
  itemOf,
  lifeKeyOf,
  refOf,
  scoreText,
  todayJst,
} from "#/life-record/index.ts";
import type { Entry, LifeItem, LifeRecallValue } from "#/life-record/index.ts";

import { lifeRevisionList } from "./life-revisions.server.ts";
import type { LifeRevision } from "./life-revisions.server.ts";

const RECALLED = pipe(
  LIFE_RECORDS,
  Arr.filter((record) => record !== "event_kind" && record !== "metric_definition"),
);

/** @hime5 watashi-mcp.life-recall.server.recall-limit */
const RECALL_LIMIT = 20;

/** @hime5 watashi-mcp.life-recall.server.summary-length */
const SUMMARY_LENGTH = 160;

/** @hime5 watashi-mcp.life-recall.server.text-start */
const TEXT_START = 0;

/** @hime5 watashi-mcp.life-recall.server.ref */
const REF = /^[a-z_]+:\d+$/u;

/** @hime5 watashi-mcp.life-recall.server.blanks */
const BLANKS = /\s+/gu;

const summaryOf = (entry: Entry): string =>
  pipe(entry.row.searchText, Str.replaceAll(BLANKS, " "), Str.slice(TEXT_START, SUMMARY_LENGTH));

/** @hime5 watashi-mcp.record-life.life-recall.hit */
type Hit = Readonly<{ ref: string; record: LifeRecordName; summary: string }>;

type RevisionMark = Pick<LifeRevision, "rev" | "op" | "at">;

/** @hime5 watashi-mcp.record-life.life-recall.detailed-hit */
type DetailedHit = Hit &
  Readonly<{ detail?: LifeItem & Readonly<{ revisions: readonly RevisionMark[] }> }>;

/** @hime5 watashi-mcp.record-life.life-recall.recalled */
export type Recalled = Limited & Readonly<{ total: number; items: readonly DetailedHit[] }>;

const hitOf = (entry: Entry): Hit => ({
  ref: refOf(entry.row),
  record: entry.row.record,
  summary: summaryOf(entry),
});

const scoreOf =
  (terms: readonly string[]) =>
  (entry: Entry): number =>
    scoreText(terms)(entry.row.searchText);

const revisionSummary = ({ rev, op, at }: LifeRevision): RevisionMark => ({ rev, op, at });

const revisionsOf = (ref: string): Effect.Effect<readonly RevisionMark[], StoreFailure, Database> =>
  lifeRevisionList(ref).pipe(Effect.map(Arr.map(revisionSummary)));

const readOne = Effect.fn(function* readOne(
  ref: string,
  today: string,
): Effect.fn.Return<Recalled, StoreFailure, Database> {
  const entry = yield* lifeKeyOf(ref).pipe(Effect.flatMap(findRecord));
  const revisions = yield* revisionsOf(ref);
  return {
    total: 1,
    items: [{ ...hitOf(entry), detail: { ...itemOf(today)(entry), revisions } }],
  };
});

const search = Effect.fn(function* search(
  input: LifeRecallValue,
  today: string,
): Effect.fn.Return<Recalled, StoreFailure, Database> {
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

export const lifeRecall = (
  input: LifeRecallValue,
): Effect.Effect<Recalled, StoreFailure, Database> =>
  todayJst.pipe(
    Effect.flatMap((today) => {
      if (REF.test(input.question)) {
        return readOne(input.question, today);
      }
      return search(input, today);
    }),
  );
