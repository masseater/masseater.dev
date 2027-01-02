import { Array as Arr, Effect, String as Str, pipe } from "effect";

import type { StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { checkEventValues } from "#/life-record/index.server.ts";
import type { Notice, ValuesCheck, Writer } from "#/life-record/index.server.ts";
import type { ItemNotices, ChangeValue, WriteItemValue } from "#/life-record/index.ts";

import { changeItem, checkChange } from "./life-change.server.ts";
import {
  checkCreate,
  createEvent,
  createItem,
  plainInsert,
  upsertDefinition,
  upsertMedia,
} from "./life-create.server.ts";
import type { Creators } from "./life-create.server.ts";
import { createFact } from "./life-fact.server.ts";
import { locating } from "./life-write-failure.ts";

/** @hime5 watashi-mcp.record-life.life-write.write-result */
export type WriteResult = Readonly<{ written: readonly string[]; notices: readonly Notice[] }>;

/** @hime5 watashi-mcp.life-write.server.creators */
const CREATORS: Creators = {
  life_event: createEvent,
  media_item: upsertMedia,
  profile_fact: createFact,
  metric_goal: plainInsert,
  owner_reflection: plainInsert,
  todo: plainInsert,
  event_kind: upsertDefinition,
  metric_definition: upsertDefinition,
};

/** @hime5 watashi-mcp.life-write.server.kind-ref-prefix */
const KIND_REF_PREFIX = "event_kind:";

const skipValues: ValuesCheck = () => Effect.void;

const isChange = (item: WriteItemValue): item is ChangeValue => "ref" in item;

const writeItem =
  (writer: Writer) =>
  (item: WriteItemValue): Effect.Effect<ItemNotices, StoreFailure, Database> => {
    if (isChange(item)) {
      return changeItem(writer)(item);
    }
    return createItem({ writer, creators: CREATORS })(item);
  };

const checkItem =
  (checkValues: ValuesCheck) =>
  (item: WriteItemValue): Effect.Effect<void, StoreFailure, Database> => {
    if (isChange(item)) {
      return checkChange(checkValues)(item);
    }
    return checkCreate(checkValues)(item);
  };

const definesKind = (item: WriteItemValue): boolean => {
  if (isChange(item)) {
    return Str.startsWith(KIND_REF_PREFIX)(item.ref);
  }
  return item.record === "event_kind";
};

const valuesCheckFor = (records: readonly WriteItemValue[]): ValuesCheck => {
  if (pipe(records, Arr.some(definesKind))) {
    return skipValues;
  }
  return checkEventValues;
};

const refsOf = (results: readonly ItemNotices[]): readonly string[] =>
  pipe(
    results,
    Arr.map((result) => result.ref),
  );

const checkAll = (
  records: readonly WriteItemValue[],
): Effect.Effect<void, StoreFailure, Database> => {
  const check = checkItem(valuesCheckFor(records));
  return Effect.forEach(
    records,
    (item, index) => check(item).pipe(locating({ index, written: [] })),
    { concurrency: 1, discard: true },
  );
};

const writeNext =
  (writer: Writer) =>
  (
    done: readonly ItemNotices[],
    item: WriteItemValue,
    index: number,
  ): Effect.Effect<readonly ItemNotices[], StoreFailure, Database> => {
    const written = refsOf(done);
    return writeItem(writer)(item).pipe(
      locating({ index, written }),
      Effect.map((result) => [...done, result]),
    );
  };

const writeAll =
  (writer: Writer) =>
  (
    records: readonly WriteItemValue[],
  ): Effect.Effect<readonly ItemNotices[], StoreFailure, Database> =>
    Effect.reduce(records, Arr.empty<ItemNotices>, writeNext(writer));

const resultOf = (results: readonly ItemNotices[]): WriteResult => ({
  written: refsOf(results),
  notices: pipe(
    results,
    Arr.flatMap((result) => result.notices),
  ),
});

export const writeLife =
  (writer: Writer) =>
  (records: readonly WriteItemValue[]): Effect.Effect<WriteResult, StoreFailure, Database> =>
    checkAll(records).pipe(Effect.andThen(writeAll(writer)(records)), Effect.map(resultOf));
