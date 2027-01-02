import { Array as Arr, Effect, Option, Predicate, Record as Rec, pipe } from "effect";

import type { InvalidRecord } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import type { LifeRecordName, Source, StorageFailed } from "#/db/index.ts";
import { LIFE_RECORD, RECORD_SOURCE, REVISION_OP, READ_RECORD } from "#/db/index.ts";
import {
  findNewest,
  scanAll,
  scanLabel,
  scanRecords,
  vocabularyNotices,
  insertRecord,
  replaceRecord,
  snapshotOf,
} from "#/life-record/index.server.ts";
import type {
  LifeEntry,
  Notice,
  ValuesCheck,
  NewRecord,
  Writer,
} from "#/life-record/index.server.ts";
import {
  assumedNotices,
  normalize,
  validateBody,
  columnsOf,
  lower,
  refOf,
  textAt,
  withDefaults,
} from "#/life-record/index.ts";
import type { ItemNotices, ChangeValue, WriteItemValue, Body } from "#/life-record/index.ts";

export type CreateItem = Exclude<WriteItemValue, ChangeValue>;

/** @hime5 watashi-mcp.record-life.life-create.create-failure */
export type CreateFailure = InvalidRecord | StorageFailed;

/** @hime5 watashi-mcp.record-life.life-create.prepared */
type Prepared = Readonly<{ input: NewRecord; assumed: readonly string[] }>;

/** @hime5 watashi-mcp.record-life.life-create.creator */
export type Creator = (
  writer: Writer,
) => (input: NewRecord) => Effect.Effect<ItemNotices, CreateFailure, Database>;

/** @hime5 watashi-mcp.life-create.server.duplicate-scan */
const DUPLICATE_SCAN = 200;

const sourceOf = (item: CreateItem): Source => {
  if ("source" in item) {
    return item.source;
  }
  return RECORD_SOURCE.definition;
};

const bodyOf = (fields: Body): Body => pipe(fields, Rec.remove("record"), Rec.remove("source"));

export const plainInsert: Creator = (writer) => (input) =>
  insertRecord(writer)(input).pipe(
    Effect.map((id) => ({ ref: refOf({ record: input.record, id }), notices: [] })),
  );

const updatedExisting =
  (writer: Writer, entry: LifeEntry) =>
  (body: Body): Effect.Effect<ItemNotices, StorageFailed, Database> => {
    const ref = refOf(entry.row);
    return replaceRecord(writer)({
      entry,
      snapshot: { ...snapshotOf(entry), body },
      op: REVISION_OP.update,
    }).pipe(
      Effect.as({
        ref,
        notices: [
          { type: "updated_existing", ref, note: "An existing record matched, so it was updated." },
        ],
      }),
    );
  };

const isSameEvent =
  (body: Body) =>
  (entry: LifeEntry): boolean =>
    entry.row.label === textAt("kind")(body) &&
    lower(textAt("text")(entry.body)) === lower(textAt("text")(body));

const duplicateNotice =
  (ref: string) =>
  (entry: LifeEntry): Notice => ({
    type: "possible_duplicate",
    ref,
    existing: refOf(entry.row),
    note: "The same event may already exist. Ask the owner which one to keep, then retract the other.",
  });

const duplicatesOf = (body: Body): Effect.Effect<readonly LifeEntry[], StorageFailed, Database> => {
  const day = Option.some(columnsOf(LIFE_RECORD.lifeEvent)(body).dayEnd);
  const same = isSameEvent(body);
  return scanRecords({
    records: [READ_RECORD.lifeEvent],
    from: day,
    to: day,
    terms: [],
    limit: DUPLICATE_SCAN,
  }).pipe(Effect.map(Arr.filter(same)));
};

export const createEvent: Creator = (writer) =>
  Effect.fn(function* createLifeEvent(input) {
    const vocabulary = yield* vocabularyNotices(writer)(input.body);
    const duplicates = yield* duplicatesOf(input.body);
    const { ref } = yield* plainInsert(writer)(input);
    const duplicateNotices = pipe(duplicates, Arr.map(duplicateNotice(ref)));
    return { ref, notices: [...vocabulary, ...duplicateNotices] };
  });

const idsOf = (body: Body): Body =>
  pipe(
    Rec.get(body, "ids"),
    Option.filter(Predicate.isObject),
    Option.getOrElse((): Body => ({})),
  );

const sharesId =
  (body: Body) =>
  (entry: LifeEntry): boolean => {
    const theirs = idsOf(entry.body);
    return pipe(
      Rec.toEntries(idsOf(body)),
      Arr.some(([key, value]) => Rec.get(theirs, key).pipe(Option.contains(value))),
    );
  };

const sharesTitle =
  (body: Body) =>
  (entry: LifeEntry): boolean =>
    entry.row.label === textAt("mediaType")(body) &&
    lower(textAt("title")(entry.body)) === lower(textAt("title")(body));

/** @hime5 watashi-mcp.record-life.life-create.media-body */
type MediaBody = Body & Readonly<{ ids: Body }>;

const mergedMedia = (entry: LifeEntry, body: Body): MediaBody => ({
  ...entry.body,
  ...body,
  ids: { ...idsOf(entry.body), ...idsOf(body) },
});

const mediaCandidates = (
  body: Body,
): Effect.Effect<readonly LifeEntry[], StorageFailed, Database> => {
  if (Rec.isEmptyRecord(idsOf(body))) {
    return scanLabel({ record: LIFE_RECORD.mediaItem, label: textAt("mediaType")(body) });
  }
  return scanAll([READ_RECORD.mediaItem]);
};

export const upsertMedia: Creator = (writer) => (input) =>
  mediaCandidates(input.body).pipe(
    Effect.map(
      Arr.findFirst((entry) => sharesId(input.body)(entry) || sharesTitle(input.body)(entry)),
    ),
    Effect.flatMap(
      Option.match({
        onNone: () => plainInsert(writer)(input),
        onSome: (entry) => updatedExisting(writer, entry)(mergedMedia(entry, input.body)),
      }),
    ),
  );

export const upsertDefinition: Creator = (writer) => (input) =>
  findNewest({ record: input.record, label: columnsOf(input.record)(input.body).label }).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => plainInsert(writer)(input),
        onSome: (entry) => updatedExisting(writer, entry)({ ...entry.body, ...input.body }),
      }),
    ),
  );

/** @hime5 watashi-mcp.record-life.life-create.creators */
export type Creators = Readonly<Record<LifeRecordName, Creator>>;

const preparedOf = Effect.fn(function* preparedOf(
  item: CreateItem,
): Effect.fn.Return<Prepared, InvalidRecord> {
  const { record } = item;
  const { body, assumed } = yield* normalize(record)(withDefaults(record)(bodyOf(item)));
  const valid = yield* validateBody(record)(body);
  return { input: { record, source: sourceOf(item), body: valid }, assumed };
});

export const checkCreate =
  (checkValues: ValuesCheck) =>
  (item: CreateItem): Effect.Effect<void, CreateFailure, Database> =>
    preparedOf(item).pipe(Effect.flatMap(({ input }) => checkValues(input)));

export const createItem = ({
  writer,
  creators,
}: Readonly<{ writer: Writer; creators: Creators }>): ((
  item: CreateItem,
) => Effect.Effect<ItemNotices, CreateFailure, Database>) =>
  Effect.fn(function* createLifeRecord(
    item: CreateItem,
  ): Effect.fn.Return<ItemNotices, CreateFailure, Database> {
    const { input, assumed } = yield* preparedOf(item);
    const result = yield* creators[input.record](writer)(input);
    return { ...result, notices: [...result.notices, ...assumedNotices(result.ref)(assumed)] };
  });
