import { groupsOf } from "@r_masseater/quinvaro";
import {
  Array as Arr,
  Option,
  Predicate,
  Record as Rec,
  Result,
  String as Str,
  pipe,
} from "effect";

import { LIFE_RECORDS } from "#/db/index.ts";
import type { LifeRecordName } from "#/db/index.ts";

import { dayRangeOf, parseTime, storedOf, timeOut } from "./life-time.ts";
import type { DayRange, TimeValue } from "./life-time.ts";

/** @hime5 watashi-mcp.life-record.life-record.body */
export type Body = Readonly<Record<string, unknown>>;

/** @hime5 watashi-mcp.life-record.life-record.columns */
export type Columns = Readonly<{
  label: string;
  about: string;
  dayStart: string;
  dayEnd: string;
  searchText: string;
}>;

/** @hime5 watashi-mcp.life-record.life-record.normalized */
export type Normalized = Readonly<{ body: Body; assumed: readonly string[] }>;

/** @hime5 watashi-mcp.life-record.life-record.span */
type Span = Readonly<{ start: string; end: string; open: boolean; untilStart: boolean }>;

/** @hime5 watashi-mcp.life-record.referable-memory */
const REFERABLE_MEMORY = "memory";

/** @hime5 watashi-mcp.life-record.referable */
const REFERABLE = Arr.append(LIFE_RECORDS, REFERABLE_MEMORY);

export type Referable = (typeof REFERABLE)[number];

/** @hime5 watashi-mcp.life-record.life-record.ref */
export type Ref = Readonly<{ record: Referable; id: number }>;

/** @hime5 watashi-mcp.life-record.no-text */
export const NO_TEXT = "";

/** @hime5 watashi-mcp.life-record.absent-field */
export const ABSENT_FIELD = "";

/** @hime5 watashi-mcp.life-record.self */
export const SELF = "self";

/** @hime5 watashi-mcp.life-record.ref-pattern */
const REF_PATTERN = /^(?<record>[a-z_]+):(?<id>\d+)$/u;

/** @hime5 watashi-mcp.life-record.time-fields */
const TIME_FIELDS: Readonly<Record<LifeRecordName, readonly string[]>> = {
  life_event: ["at", "until"],
  media_item: ["firstAt", "lastAt", "acquiredAt"],
  profile_fact: ["since", "until"],
  metric_goal: ["since", "until"],
  owner_reflection: ["from", "to"],
  todo: ["dueAt"],
  event_kind: [],
  metric_definition: [],
};

/** @hime5 watashi-mcp.life-record.spans */
const SPANS: Readonly<Record<LifeRecordName, Span>> = {
  life_event: { start: "at", end: "until", open: false, untilStart: false },
  media_item: { start: "firstAt", end: "lastAt", open: false, untilStart: false },
  profile_fact: { start: "since", end: "until", open: true, untilStart: true },
  metric_goal: { start: "since", end: "until", open: true, untilStart: false },
  owner_reflection: { start: "from", end: "to", open: true, untilStart: false },
  todo: { start: "dueAt", end: "dueAt", open: false, untilStart: false },
  event_kind: { start: ABSENT_FIELD, end: ABSENT_FIELD, open: true, untilStart: false },
  metric_definition: { start: ABSENT_FIELD, end: ABSENT_FIELD, open: true, untilStart: false },
};

/** @hime5 watashi-mcp.life-record.label-fields */
const LABEL_FIELDS: Readonly<Record<LifeRecordName, string>> = {
  life_event: "kind",
  media_item: "mediaType",
  profile_fact: "topic",
  metric_goal: "metric",
  owner_reflection: ABSENT_FIELD,
  todo: "status",
  event_kind: "kind",
  metric_definition: "metric",
};

/** @hime5 watashi-mcp.life-record.about-fields */
const ABOUT_FIELDS: Readonly<Record<LifeRecordName, string>> = {
  life_event: ABSENT_FIELD,
  media_item: "title",
  profile_fact: "about",
  metric_goal: "name",
  owner_reflection: ABSENT_FIELD,
  todo: "title",
  event_kind: ABSENT_FIELD,
  metric_definition: ABSENT_FIELD,
};

/** @hime5 watashi-mcp.life-record.defaults */
const DEFAULTS: Readonly<Record<LifeRecordName, Body>> = {
  life_event: {},
  media_item: {},
  profile_fact: { about: SELF },
  metric_goal: {},
  owner_reflection: {},
  todo: { status: "open", priority: "normal" },
  event_kind: {},
  metric_definition: {},
};

export const stringAt =
  (key: string) =>
  (body: Body): Option.Option<string> =>
    pipe(Rec.get(body, key), Option.filter(Predicate.isString));

export const textAt =
  (key: string) =>
  (body: Body): string =>
    pipe(
      stringAt(key)(body),
      Option.getOrElse(() => NO_TEXT),
    );

const assumedOf = (key: string, time: TimeValue): readonly string[] => {
  if (time.kind === "instant" && time.assumedZone) {
    return [key];
  }
  return [];
};

const withTime =
  ({ body, assumed }: Normalized, key: string) =>
  (time: TimeValue): Normalized => ({
    body: { ...body, [key]: storedOf(time) },
    assumed: [...assumed, ...assumedOf(key, time)],
  });

const parsedField =
  (normalized: Normalized, key: string) =>
  (input: string): Result.Result<Normalized, string> =>
    pipe(parseTime(input), Result.map(withTime(normalized, key)));

const normalizeField =
  (key: string) =>
  (normalized: Normalized): Result.Result<Normalized, string> =>
    Option.match(stringAt(key)(normalized.body), {
      onNone: () => Result.succeed(normalized),
      onSome: parsedField(normalized, key),
    });

const initialOf = (body: Body): Result.Result<Normalized, string> =>
  Result.succeed({ body, assumed: [] });

export const normalizeTimes =
  (record: LifeRecordName) =>
  (body: Body): Result.Result<Normalized, string> =>
    Arr.reduce(TIME_FIELDS[record], initialOf(body), (state, key) =>
      pipe(state, Result.flatMap(normalizeField(key))),
    );

const fieldOut =
  (body: Body) =>
  (out: Body, key: string): Body =>
    Option.match(stringAt(key)(body), {
      onNone: () => out,
      onSome: (stored) => ({ ...out, [key]: timeOut(stored) }),
    });

export const timesOut =
  (record: LifeRecordName) =>
  (body: Body): Body =>
    Arr.reduce(TIME_FIELDS[record], body, fieldOut(body));

const rangeAt =
  (key: string) =>
  (body: Body): Option.Option<DayRange> =>
    pipe(stringAt(key)(body), Option.map(dayRangeOf));

const edgeOf =
  (untilStart: boolean) =>
  (range: DayRange): string => {
    if (untilStart) {
      return range.start;
    }
    return range.end;
  };

const endOf = ({ start, end, open, untilStart }: Span, body: Body): string => {
  const own = pipe(rangeAt(end)(body), Option.map(edgeOf(untilStart)));
  const fallback = pipe(
    rangeAt(start)(body),
    Option.filter(() => !open),
    Option.map((range) => range.end),
  );
  return pipe(
    own,
    Option.orElse(() => fallback),
    Option.getOrElse(() => NO_TEXT),
  );
};

const startOf = ({ start }: Span, body: Body): string =>
  pipe(
    rangeAt(start)(body),
    Option.map((range) => range.start),
    Option.getOrElse(() => NO_TEXT),
  );

const stringsIn = (value: unknown): readonly string[] => {
  if (Predicate.isString(value)) {
    return [value];
  }
  if (Arr.isArray(value)) {
    return pipe(value, Arr.flatMap(stringsIn));
  }
  if (Predicate.isObject(value)) {
    return pipe(Rec.values(value), Arr.flatMap(stringsIn));
  }
  return [];
};

export const columnsOf =
  (record: LifeRecordName) =>
  (body: Body): Columns => {
    const span = SPANS[record];
    return {
      label: textAt(LABEL_FIELDS[record])(body),
      about: textAt(ABOUT_FIELDS[record])(body),
      dayStart: startOf(span, body),
      dayEnd: endOf(span, body),
      searchText: pipe(stringsIn(body), Arr.join(" ")),
    };
  };

export const withDefaults =
  (record: LifeRecordName) =>
  (body: Body): Body => ({ ...DEFAULTS[record], ...body });

const isReferable = (record: string): record is Referable =>
  pipe(REFERABLE, Arr.contains<string>(record));

export const refOf = ({ record, id }: Readonly<{ record: string; id: number }>): string =>
  `${record}:${id}`;

export const parseRef = (ref: string): Option.Option<Ref> =>
  pipe(
    groupsOf(REF_PATTERN)(ref),
    Option.flatMap(({ record = NO_TEXT, id = NO_TEXT }) =>
      pipe(
        Option.liftPredicate(record, isReferable),
        Option.map((name) => ({ record: name, id: Number(id) })),
      ),
    ),
  );

export const isLifeRecord = (record: Referable): record is LifeRecordName =>
  record !== REFERABLE_MEMORY;

export const lower = Str.toLowerCase;
