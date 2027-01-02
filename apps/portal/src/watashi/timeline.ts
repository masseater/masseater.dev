import { Array as Arr, Option, Order, Schema, String as Str, pipe } from "effect";

import { sortKey } from "#/show-time/index.ts";

import { datedOf, labelsOf } from "./life-item.ts";
import type { LifeItemValue } from "./life-item.ts";

/** @hime5 portal.watashi.timeline.personal-event */
const PersonalEvent = Schema.Struct({
  occurredOn: Schema.String,
  title: Schema.String,
  note: Schema.String,
  topics: Schema.Array(Schema.String),
});

/** @hime5 portal.watashi.timeline.personal-timeline */
export const PersonalTimeline = Schema.Array(PersonalEvent);

type PersonalEventValue = typeof PersonalEvent.Type;

/** @hime5 portal.watashi.timeline.timeline-entry-schema */
export const TimelineEntrySchema = Schema.Struct({
  key: Schema.String,
  when: Schema.String,
  order: Schema.String,
  title: Schema.String,
  note: Schema.String,
  labels: Schema.Array(Schema.String),
});

export type TimelineEntry = typeof TimelineEntrySchema.Type;

/** @hime5 portal.timeline.dated */
const DATED = /^\d{4}/u;

/** @hime5 portal.timeline.start */
const START = "";

const fromPersonal = (events: readonly PersonalEventValue[]): readonly TimelineEntry[] =>
  pipe(
    events,
    Arr.mapAccum(START, (previous, event, index) => {
      const order = pipe(
        Option.liftPredicate(event.occurredOn, (day) => DATED.test(day)),
        Option.getOrElse(() => previous),
      );
      const entry: TimelineEntry = {
        key: `personal:${String(index)}`,
        when: event.occurredOn,
        order,
        title: event.title,
        note: event.note,
        labels: event.topics,
      };
      return [order, entry];
    }),
    ([, entries]) => entries,
  );

const fromLife = (item: LifeItemValue): readonly TimelineEntry[] =>
  pipe(
    datedOf(item),
    Option.map(({ key, at, shown, title }): TimelineEntry => ({
      key,
      when: shown,
      order: sortKey(at),
      title,
      note: "",
      labels: labelsOf(item),
    })),
    Option.toArray,
  );

const byOrder = Order.mapInput(Str.Order, (entry: TimelineEntry) => entry.order);

export const mergeTimeline = ({
  personal,
  life,
}: Readonly<{
  personal: typeof PersonalTimeline.Type;
  life: readonly LifeItemValue[];
}>): readonly TimelineEntry[] =>
  pipe([...fromPersonal(personal), ...pipe(life, Arr.flatMap(fromLife))], Arr.sortBy(byOrder));
