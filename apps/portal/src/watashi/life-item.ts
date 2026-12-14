import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import { messages } from "#/config/index.ts";
import { TimeOut, shownTime } from "#/model/index.ts";

/** @hime5 portal.watashi.life-item.names */
const Names = Schema.Array(Schema.String);

/** @hime5 portal.watashi.life-item.life-item */
const LifeItem = Schema.Struct({
  ref: Schema.String,
  source: Schema.String,
  text: Schema.optionalKey(Schema.String),
  title: Schema.optionalKey(Schema.String),
  statement: Schema.optionalKey(Schema.String),
  name: Schema.optionalKey(Schema.String),
  topic: Schema.optionalKey(Schema.String),
  kind: Schema.optionalKey(Schema.String),
  mediaType: Schema.optionalKey(Schema.String),
  status: Schema.optionalKey(Schema.String),
  creator: Schema.optionalKey(Schema.String),
  place: Schema.optionalKey(Schema.String),
  at: Schema.optionalKey(TimeOut),
  since: Schema.optionalKey(TimeOut),
  due: Schema.optionalKey(TimeOut),
  people: Schema.optionalKey(Names),
  tags: Schema.optionalKey(Names),
});

/** @hime5 portal.watashi.life-item.life-page */
export const LifePage = Schema.Struct({ total: Schema.Int, items: Schema.Array(LifeItem) });

export type LifeItemValue = typeof LifeItem.Type;

/** @hime5 portal.life-item.record-labels */
const RECORD_LABELS: Readonly<Record<string, () => LocalizedText>> = {
  life_event: () => messages.text("recordLifeEvent"),
  media_item: () => messages.text("recordMediaItem"),
  profile_fact: () => messages.text("recordProfileFact"),
  metric_goal: () => messages.text("recordMetricGoal"),
  owner_reflection: () => messages.text("recordReflection"),
  todo: () => messages.text("recordTodo"),
  event_kind: () => messages.text("recordEventKind"),
  metric_definition: () => messages.text("recordMetricDefinition"),
};

const recordOf = (ref: string): string => pipe(ref, Str.split(":"), Arr.headNonEmpty);

/** @stability experimental */
export const recordLabel = (ref: string): LocalizedText =>
  Option.match(Option.fromUndefinedOr(RECORD_LABELS[recordOf(ref)]), {
    onNone: () => verbatim(recordOf(ref)),
    onSome: (label) => label(),
  });

export const headline = (item: LifeItemValue): string =>
  pipe(
    [item.text, item.title, item.statement, item.name],
    Arr.map(Option.fromUndefinedOr),
    Option.firstSomeOf,
    Option.getOrElse(() => item.ref),
  );

/** @hime5 portal.watashi.life-item.dated-item */
export type DatedItem = Readonly<{
  key: string;
  at: NonNullable<LifeItemValue["at"]>;
  shown: string;
  title: string;
}>;

export const datedOf = (item: LifeItemValue): Option.Option<DatedItem> =>
  pipe(
    Option.fromUndefinedOr(item.at),
    Option.map((at) => ({ key: item.ref, at, shown: shownTime(at), title: headline(item) })),
  );

export const labelsOf = (item: LifeItemValue): readonly string[] =>
  Arr.getSomes([
    Option.fromUndefinedOr(item.kind),
    Option.fromUndefinedOr(item.mediaType),
    Option.fromUndefinedOr(item.topic),
    Option.fromUndefinedOr(item.status),
    Option.fromUndefinedOr(item.place),
    ...pipe(item.people ?? [], Arr.map(Option.some)),
    ...pipe(item.tags ?? [], Arr.map(Option.some)),
  ]);
