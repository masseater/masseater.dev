import { Schema } from "effect";

const Body = Schema.Record(Schema.String, Schema.Unknown);

const Items = Schema.Array(Body);

const Notices = Schema.optionalKey(Items);

const Count = Schema.Int;

/** @hime5 watashi-mcp.life-tool-output.summary */
const Summary = {
  value: Schema.optionalKey(Schema.Finite),
  total: Schema.Finite,
  perLoggedDay: Schema.optionalKey(Schema.Finite),
  perCalendarDay: Schema.optionalKey(Schema.Finite),
  min: Schema.optionalKey(Schema.Finite),
  max: Schema.optionalKey(Schema.Finite),
  daysLogged: Count,
};

const Period = Schema.Struct({ from: Schema.String, to: Schema.String });

const Names = Schema.Array(Schema.String);

const Hit = Schema.Struct({
  ref: Schema.String,
  record: Schema.String,
  summary: Schema.String,
  detail: Schema.optionalKey(Body),
});

const Bucket = Schema.Struct({
  bucket: Schema.String,
  value: Schema.optionalKey(Schema.Finite),
  daysLogged: Count,
});

const Compare = Schema.Struct({ ...Period.fields, ...Summary });

const Buckets = Schema.Array(Bucket);

export const LifeWriteOutput = Schema.Struct({
  written: Names.annotate({ description: "Refs of the written records" }),
  notices: Items,
});

export const LifeRecallOutput = Schema.Struct({
  total: Count,
  items: Schema.Array(Hit),
  notices: Notices,
});

export const LifeReviewOutput = Schema.Struct({
  period: Period,
  kindCounts: Schema.Record(Schema.String, Count),
  metrics: Items,
  goals: Items,
  todosDone: Items,
  todosAdded: Items,
  openTodos: Items,
  upcoming: Items,
  factChanges: Items,
  media: Items,
  eventsWithoutValues: Items,
  lastReflection: Schema.NullOr(Body),
});

export const LifeTrendOutput = Schema.Struct({
  metric: Schema.String,
  aggregate: Schema.String,
  ...Summary,
  daysWithAnyRecord: Count,
  firstRecord: Schema.optionalKey(Schema.String),
  buckets: Schema.optionalKey(Buckets),
  compare: Schema.optionalKey(Compare),
});
