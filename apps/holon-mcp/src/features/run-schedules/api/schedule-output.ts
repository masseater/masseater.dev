import { Schema } from "effect";

const Nullable = Schema.NullOr(Schema.Int);

const NullableText = Schema.NullOr(Schema.String);

const Run = Schema.Struct({
  id: Schema.Int,
  slot: Nullable,
  createdAt: Schema.Int,
  takenAt: Nullable,
  repliedAt: Nullable,
  threadUrl: NullableText,
  reply: NullableText,
});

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
  enabled: Schema.Boolean,
  nextRun: Schema.NullOr(Schema.Int).annotate({ description: "Epoch milliseconds" }),
  lastRun: Schema.NullOr(Run),
});

export const ListSchedulesInput = Schema.Struct({});

export const SchedulesOutput = Schema.Struct({ schedules: Schema.Array(ScheduleOutput) });
