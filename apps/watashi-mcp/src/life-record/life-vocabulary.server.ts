import { Validator } from "@cfworker/json-schema";
import {
  Array as Arr,
  Effect,
  Option,
  Predicate,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";
import { distance } from "fastest-levenshtein";

import { InvalidRecord } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import type { LifeRecordName, StorageFailed } from "#/db/index.ts";
import { LIFE_RECORD, RECORD_SOURCE, READ_RECORD } from "#/db/index.ts";

import { lower, refOf, stringAt } from "./life-record.ts";
import type { Body } from "./life-record.ts";
import { findNewest, scanAll } from "./life-store.server.ts";
import type { LifeEntry } from "./life-store.server.ts";
import { insertRecord } from "./life-writer.server.ts";
import type { Writer } from "./life-writer.server.ts";

/** @hime5 watashi-mcp.life-record.life-vocabulary.notice */
export type Notice = Readonly<{ type: string; ref: string } & Record<string, unknown>>;

const DEFINITIONS = [LIFE_RECORD.eventKind, LIFE_RECORD.metricDefinition] as const;

type Definition = (typeof DEFINITIONS)[number];

/** @hime5 watashi-mcp.life-record.life-vocabulary.values-check */
export type ValuesCheck = (
  checked: Readonly<{ record: LifeRecordName; body: Body }>,
) => Effect.Effect<void, InvalidRecord | StorageFailed, Database>;

/** @hime5 watashi-mcp.life-record.life-vocabulary.similar */
type Similar = Readonly<{ name: string; description: string }>;

/** @hime5 watashi-mcp.life-vocabulary.server.max-distance */
const MAX_DISTANCE = 2;

/** @hime5 watashi-mcp.life-vocabulary.server.max-similar */
const MAX_SIMILAR = 3;

/** @hime5 watashi-mcp.life-vocabulary.server.name-fields */
const NAME_FIELDS: Readonly<Record<Definition, string>> = {
  event_kind: "kind",
  metric_definition: "metric",
};

/** @hime5 watashi-mcp.life-vocabulary.server.hints */
const HINTS: Readonly<Record<Definition, string>> = {
  event_kind:
    "If it means the same as a similar kind, rewrite the record with that kind (life_write with ref and kind). Otherwise write an event_kind with description and valuesSchema.",
  metric_definition:
    "If it means the same as a similar metric, rewrite the values with that metric (life_write with ref and values). Otherwise write a metric_definition with unit and aggregate.",
};

/** @hime5 watashi-mcp.life-vocabulary.server.notice-types */
const NOTICE_TYPES: Readonly<Record<Definition, string>> = {
  event_kind: "new_kind",
  metric_definition: "new_metric",
};

const isClose =
  (name: string) =>
  (other: string): boolean =>
    other !== name &&
    (distance(lower(other), lower(name)) <= MAX_DISTANCE ||
      Str.includes(lower(name))(lower(other)) ||
      Str.includes(lower(other))(lower(name)));

const similarOf = (entry: LifeEntry): Similar => ({
  name: entry.row.label,
  description: pipe(
    stringAt("description")(entry.body),
    Option.getOrElse(() => ""),
  ),
});

const similarTo =
  (name: string) =>
  (entries: readonly LifeEntry[]): readonly Similar[] =>
    pipe(
      entries,
      Arr.filter((entry) => isClose(name)(entry.row.label)),
      Arr.map(similarOf),
      Arr.take(MAX_SIMILAR),
    );

const registered = (
  writer: Writer,
  definition: Definition,
): ((name: string) => Effect.Effect<Notice, StorageFailed, Database>) =>
  Effect.fn(function* registerDefinition(
    name: string,
  ): Effect.fn.Return<Notice, StorageFailed, Database> {
    const existing = yield* scanAll([definition]);
    const id = yield* insertRecord(writer)({
      record: definition,
      source: RECORD_SOURCE.definition,
      body: Rec.singleton(NAME_FIELDS[definition], name),
    });
    return {
      type: NOTICE_TYPES[definition],
      ref: refOf({ record: definition, id }),
      name,
      similar: similarTo(name)(existing),
      hint: HINTS[definition],
    };
  });

const ensureDefined =
  (writer: Writer, definition: Definition) =>
  (name: string): Effect.Effect<Option.Option<Notice>, StorageFailed, Database> =>
    findNewest({ record: definition, label: name }).pipe(
      Effect.flatMap(
        Option.match({
          onNone: () => registered(writer, definition)(name).pipe(Effect.asSome),
          onSome: () => Effect.succeedNone,
        }),
      ),
    );

export const valuesOf = (body: Body): Body =>
  pipe(
    Rec.get(body, "values"),
    Option.filter(Predicate.isObject),
    Option.getOrElse((): Body => ({})),
  );

export const metricKeysOf = (body: Body): readonly string[] =>
  pipe(valuesOf(body), Rec.filter(Predicate.isNumber), Rec.keys);

const allowedOf = (schema: Body): string =>
  pipe(
    Rec.get(schema, "properties"),
    Option.filter(Predicate.isObject),
    Option.map(Rec.keys),
    Option.map(Arr.join(", ")),
    Option.getOrElse(() => "(any)"),
  );

const schemaErrors = (schema: Body, values: Body): readonly string[] =>
  pipe(
    new Validator(schema).validate(values).errors,
    Arr.map((unit) => `${unit.instanceLocation}: ${unit.error}`),
  );

const checkValues =
  (kind: string, values: Body) =>
  (schema: Body): Effect.Effect<void, InvalidRecord> =>
    Arr.match(schemaErrors(schema, values), {
      onEmpty: () => Effect.void,
      onNonEmpty: (errors) =>
        Effect.fail(
          InvalidRecord.make({
            message: `values do not follow the valuesSchema of kind "${kind}": ${Arr.join(errors, "; ")}. Allowed keys: ${allowedOf(schema)}. To add a key, widen the valuesSchema with life_write record event_kind first.`,
          }),
        ),
    });

const kindSchemaOf = (entry: LifeEntry): Option.Option<Body> =>
  pipe(Rec.get(entry.body, "valuesSchema"), Option.filter(Predicate.isObject));

const validateKind =
  (kind: string, body: Body) =>
  (definition: Option.Option<LifeEntry>): Effect.Effect<void, InvalidRecord> => {
    const check = checkValues(kind, valuesOf(body));
    return pipe(
      definition,
      Option.flatMap(kindSchemaOf),
      Option.match({ onNone: () => Effect.void, onSome: check }),
    );
  };

const checkKindValues =
  (body: Body) =>
  (kind: string): Effect.Effect<void, InvalidRecord | StorageFailed, Database> =>
    findNewest({ record: LIFE_RECORD.eventKind, label: kind }).pipe(
      Effect.flatMap(validateKind(kind, body)),
    );

export const checkEventValues: ValuesCheck = ({ record, body }) => {
  if (record !== READ_RECORD.lifeEvent) {
    return Effect.void;
  }
  return pipe(
    stringAt("kind")(body),
    Option.match({ onNone: () => Effect.void, onSome: checkKindValues(body) }),
  );
};

const kindNotices =
  (writer: Writer, body: Body) =>
  (kind: string): Effect.Effect<readonly Notice[], InvalidRecord | StorageFailed, Database> =>
    checkKindValues(body)(kind).pipe(
      Effect.andThen(ensureDefined(writer, LIFE_RECORD.eventKind)(kind)),
      Effect.map(Option.toArray),
    );

export const vocabularyNotices = (
  writer: Writer,
): ((body: Body) => Effect.Effect<readonly Notice[], InvalidRecord | StorageFailed, Database>) =>
  Effect.fn(function* registerVocabulary(
    body: Body,
  ): Effect.fn.Return<readonly Notice[], InvalidRecord | StorageFailed, Database> {
    const kinds = yield* pipe(
      stringAt("kind")(body),
      Option.match({
        onNone: () => Effect.succeed<readonly Notice[]>([]),
        onSome: kindNotices(writer, body),
      }),
    );
    const metrics = yield* Effect.forEach(
      metricKeysOf(body),
      ensureDefined(writer, LIFE_RECORD.metricDefinition),
      { concurrency: 1 },
    );
    return [...kinds, ...Arr.getSomes(metrics)];
  });
