import { Schema } from "effect";

/** @hime5 holon-mcp.schedule-output.nullable */
const Nullable = Schema.NullOr(Schema.Int);

/** @hime5 holon-mcp.schedule-output.nullable-text */
const NullableText = Schema.NullOr(Schema.String);

/** @hime5 holon-mcp.schedule-output.run */
const Run = Schema.Struct({
  id: Schema.Int,
  slot: Nullable,
  createdAt: Schema.Int,
  takenAt: Nullable,
  repliedAt: Nullable,
  threadUrl: NullableText,
  reply: NullableText,
});

/** @hime5 holon-mcp.schedule-output.schedule-output */
const ScheduleOutput = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  description: Schema.String,
  cron: Schema.String,
  timezone: Schema.String,
  times: Schema.Array(Schema.String).annotate({
    description: "The times of day it runs in timezone, HH:MM",
  }),
  weekdays: Schema.Array(Schema.Int).annotate({
    description: "0 is Sunday; empty when it runs every day",
  }),
  project: NullableText,
  model: NullableText,
  prompt: Schema.String,
  nextRun: Schema.NullOr(Schema.Int).annotate({ description: "Epoch milliseconds" }),
  lastRun: Schema.NullOr(Run),
});

/** @hime5 holon-mcp.schedule-output.list-schedules-input */
export const ListSchedulesInput = Schema.Struct({});

/** @hime5 holon-mcp.schedule-output.schedules-output */
export const SchedulesOutput = Schema.Struct({ schedules: Schema.Array(ScheduleOutput) });
