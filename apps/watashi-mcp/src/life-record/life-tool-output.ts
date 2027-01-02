import { Schema } from "effect";

/** @hime5 watashi-mcp.life-record.life-tool-output.body */
const Body = Schema.Record(Schema.String, Schema.Unknown);

/** @hime5 watashi-mcp.life-record.life-tool-output.body-list */
const BodyList = Schema.Array(Body);

/** @hime5 watashi-mcp.life-record.life-tool-output.notices */
const Notices = Schema.optionalKey(BodyList);

/** @hime5 watashi-mcp.life-record.life-tool-output.count */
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

/** @hime5 watashi-mcp.life-record.life-tool-output.period */
const Period = Schema.Struct({ from: Schema.String, to: Schema.String });

/** @hime5 watashi-mcp.life-record.life-tool-output.names */
const Names = Schema.Array(Schema.String);

/** @hime5 watashi-mcp.life-record.life-tool-output.hit */
const Hit = Schema.Struct({
  ref: Schema.String,
  record: Schema.String,
  summary: Schema.String,
  detail: Schema.optionalKey(Body),
});

/** @hime5 watashi-mcp.life-record.life-tool-output.bucket */
const Bucket = Schema.Struct({
  bucket: Schema.String,
  value: Schema.optionalKey(Schema.Finite),
  daysLogged: Count,
});

/** @hime5 watashi-mcp.life-record.life-tool-output.compare */
const Compare = Schema.Struct({ ...Period.fields, ...Summary });

/** @hime5 watashi-mcp.life-record.life-tool-output.buckets */
const Buckets = Schema.Array(Bucket);

/** @hime5 watashi-mcp.life-record.life-tool-output.life-write-output */
export const LifeWriteOutput = Schema.Struct({
  written: Names.annotate({ description: "Refs of the written records" }),
  notices: BodyList,
});

/** @hime5 watashi-mcp.life-record.life-tool-output.life-recall-output */
export const LifeRecallOutput = Schema.Struct({
  total: Count,
  items: Schema.Array(Hit),
  notices: Notices,
});

/** @hime5 watashi-mcp.life-record.life-tool-output.life-review-output */
export const LifeReviewOutput = Schema.Struct({
  period: Period,
  kindCounts: Schema.Record(Schema.String, Count),
  metrics: BodyList,
  goals: BodyList,
  todosDone: BodyList,
  todosAdded: BodyList,
  openTodos: BodyList,
  upcoming: BodyList,
  factChanges: BodyList,
  media: BodyList,
  eventsWithoutValues: BodyList,
  lastReflection: Schema.NullOr(Body),
});

/** @hime5 watashi-mcp.life-record.life-tool-output.life-trend-output */
export const LifeTrendOutput = Schema.Struct({
  metric: Schema.String,
  aggregate: Schema.String,
  ...Summary,
  daysWithAnyRecord: Count,
  firstRecord: Schema.optionalKey(Schema.String),
  buckets: Schema.optionalKey(Buckets),
  compare: Schema.optionalKey(Compare),
});
