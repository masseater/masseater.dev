import { Option, Result, Schema, pipe } from "effect";

import { LIFE_RECORDS, READ_RECORD, READ_RECORDS, RECORD_SOURCE } from "#/db/index.ts";
import {
  EventKindBody,
  LifeEventBody,
  MEDIA_STATUSES,
  MEDIA_TYPES,
  MediaItemBody,
  MetricDefinitionBody,
  MetricGoalBody,
  OwnerReflectionBody,
  ProfileFactBody,
  Ref,
  TODO_STATUSES,
  Time,
  TodoBody,
} from "#/life-record/life-body.ts";

import { dayBound, parseTime } from "./life-time.ts";

/** @hime5 watashi-mcp.life-input.min-one */
const MIN_ONE = 1;

/** @hime5 watashi-mcp.life-input.default-read-limit */
export const DEFAULT_READ_LIMIT = 20;

/** @hime5 watashi-mcp.life-input.max-read-limit */
const MAX_READ_LIMIT = 1000;

/** @hime5 watashi-mcp.life-input.default-periods */
export const DEFAULT_PERIODS = 4;

/** @hime5 watashi-mcp.life-input.max-periods */
const MAX_PERIODS = 24;

/** @hime5 watashi-mcp.life-input.read-orders */
const READ_ORDERS = ["time", "recent", "relevance"] as const;

/** @hime5 watashi-mcp.life-record.life-input.text */
const Text = Schema.NonEmptyString;

/** @hime5 watashi-mcp.life-record.life-input.names */
const Names = Schema.Array(Text);

const Source = Schema.Literals([
  RECORD_SOURCE.said,
  RECORD_SOURCE.provided,
  RECORD_SOURCE.imported,
]);

/** @hime5 watashi-mcp.life-record.life-input.moment */
const Moment = Time.check(
  Schema.makeFilter((text: string) =>
    Result.match(parseTime(text), { onFailure: (message) => message, onSuccess: () => true }),
  ),
);

/** @hime5 watashi-mcp.life-record.life-input.span */
type Span = Readonly<{ from?: string; to?: string }>;

const inOrder = ({ from, to }: Span): boolean =>
  pipe(
    Option.all([dayBound("start")(from), dayBound("end")(to)]),
    Option.match({ onNone: () => true, onSome: ([start, end]) => start <= end }),
  );

/** @hime5 watashi-mcp.life-input.ordered */
const ordered = Schema.makeFilter(
  (span: Span) => inOrder(span) || "to must be the same day as from or later",
);

/** @hime5 watashi-mcp.life-record.life-input.revision-number */
const RevisionNumber = Schema.Int.check(Schema.isGreaterThanOrEqualTo(MIN_ONE));

/** @hime5 watashi-mcp.life-record.life-input.retract */
const Retract = Schema.Literal(true).annotate({
  description: "Pass reason too",
});

/** @hime5 watashi-mcp.life-record.life-input.restore-to */
const RestoreTo = RevisionNumber.annotate({
  description: "Revision number from life_recall, which lists revisions when you pass a ref",
});

/** @hime5 watashi-mcp.life-record.life-input.change-fields */
const ChangeFields = Schema.Struct({
  ref: Ref,
  retract: Schema.optionalKey(Retract),
  reason: Schema.optionalKey(Text),
  restoreTo: Schema.optionalKey(RestoreTo),
});

/** @hime5 watashi-mcp.life-record.life-input.change */
const Change = Schema.StructWithRest(ChangeFields, [
  Schema.Record(Schema.String, Schema.Unknown),
]).annotate({
  description: "Change a record. Other keys replace its fields; null removes one",
});

/** @hime5 watashi-mcp.life-record.life-input.life-event-create */
const LifeEventCreate = Schema.Struct({
  record: Schema.Literal("life_event"),
  source: Source,
  ...LifeEventBody.fields,
});

/** @hime5 watashi-mcp.life-record.life-input.media-item-create */
const MediaItemCreate = Schema.Struct({
  record: Schema.Literal("media_item"),
  source: Source,
  ...MediaItemBody.fields,
});

/** @hime5 watashi-mcp.life-record.life-input.profile-fact-create */
const ProfileFactCreate = Schema.Struct({
  record: Schema.Literal("profile_fact"),
  source: Source,
  ...ProfileFactBody.fields,
});

/** @hime5 watashi-mcp.life-record.life-input.metric-goal-create */
const MetricGoalCreate = Schema.Struct({
  record: Schema.Literal("metric_goal"),
  source: Source,
  ...MetricGoalBody.fields,
});

/** @hime5 watashi-mcp.life-record.life-input.owner-reflection-create */
const OwnerReflectionCreate = Schema.Struct({
  record: Schema.Literal("owner_reflection"),
  source: Source,
  ...OwnerReflectionBody.fields,
});

/** @hime5 watashi-mcp.life-record.life-input.todo-create */
const TodoCreate = Schema.Struct({
  record: Schema.Literal("todo"),
  source: Source,
  ...TodoBody.fields,
});

/** @hime5 watashi-mcp.life-record.life-input.event-kind-create */
const EventKindCreate = Schema.Struct({
  record: Schema.Literal("event_kind"),
  ...EventKindBody.fields,
});

/** @hime5 watashi-mcp.life-record.life-input.metric-definition-create */
const MetricDefinitionCreate = Schema.Struct({
  record: Schema.Literal("metric_definition"),
  ...MetricDefinitionBody.fields,
});

/** @hime5 watashi-mcp.life-record.life-input.write-item */
const WriteItem = Schema.Union([
  Change,
  LifeEventCreate,
  MediaItemCreate,
  ProfileFactCreate,
  MetricGoalCreate,
  OwnerReflectionCreate,
  TodoCreate,
  EventKindCreate,
  MetricDefinitionCreate,
]);

/** @hime5 watashi-mcp.life-record.life-input.life-write-input */
export const LifeWriteInput = Schema.Struct({
  records: Schema.Array(WriteItem).check(Schema.isMinLength(MIN_ONE)).annotate({
    description:
      "One record per event. source: said in this conversation, provided as a file or screen, or imported from a linked service; never AI memos or guesses. Times are ISO 8601; a time without a zone is Asia/Tokyo. On error nothing was written except the refs after Already written",
  }),
});

/** @hime5 watashi-mcp.life-record.life-input.read-limit */
const ReadLimit = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_ONE, maximum: MAX_READ_LIMIT }),
).annotate({ description: `Default ${DEFAULT_READ_LIMIT}` });

/** @hime5 watashi-mcp.life-record.life-input.periods */
const Periods = Schema.Int.check(Schema.isBetween({ minimum: MIN_ONE, maximum: MAX_PERIODS }));

export { READ_RECORD };

/** @hime5 watashi-mcp.life-record.life-input.life-read-input */
export const LifeReadInput = Schema.Struct({
  ref: Schema.optionalKey(Ref),
  revisions: Schema.optionalKey(Schema.Boolean),
  record: Schema.optionalKey(
    Schema.Literals(READ_RECORDS).annotate({
      description:
        "Omit to search life_event, profile_fact and owner_reflection. digest: material to review from–to. event_kind: lists kinds, metrics, people, places, tags and topics",
    }),
  ),
  query: Schema.optionalKey(Text),
  from: Schema.optionalKey(
    Moment.annotate({ description: "ISO 8601. A time without a zone is Asia/Tokyo" }),
  ),
  to: Schema.optionalKey(Moment),
  kinds: Schema.optionalKey(Names),
  people: Schema.optionalKey(Names),
  place: Schema.optionalKey(Text),
  tags: Schema.optionalKey(Names),
  about: Schema.optionalKey(Text),
  asOf: Schema.optionalKey(Moment),
  topics: Schema.optionalKey(Names),
  withHistory: Schema.optionalKey(Schema.Boolean),
  mediaType: Schema.optionalKey(Schema.Literals(MEDIA_TYPES)),
  status: Schema.optionalKey(Schema.Literals([...MEDIA_STATUSES, ...TODO_STATUSES])),
  creator: Schema.optionalKey(Text),
  order: Schema.optionalKey(Schema.Literals(READ_ORDERS)),
  limit: Schema.optionalKey(ReadLimit),
  fields: Schema.optionalKey(
    Names.annotate({ description: 'Paths to return, such as ["at.jst", "values.drinks"]' }),
  ),
  periods: Schema.optionalKey(
    Periods.annotate({
      description: `metric_goal periods to look back. Default ${DEFAULT_PERIODS}`,
    }),
  ),
}).check(ordered);

export type WriteItemValue = typeof WriteItem.Type;

export type ChangeValue = typeof Change.Type;

export type LifeReadValue = typeof LifeReadInput.Type;
