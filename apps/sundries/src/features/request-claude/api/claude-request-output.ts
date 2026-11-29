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

export const ScheduleOutput = Schema.Struct({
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

const RequestOutput = Schema.Struct({
  id: Schema.Int,
  text: Schema.String,
  sender: Schema.String,
  createdAt: Schema.Int,
  takenAt: Nullable,
  threadUrl: NullableText,
  reply: NullableText,
  repliedAt: Nullable,
  project: NullableText,
  scheduleId: NullableText,
  slot: Nullable,
});

const Requests = Schema.Array(RequestOutput);

export const SendOutput = Schema.Struct({
  id: Schema.Int.annotate({ description: "Find the reply with list_claude_replies" }),
  woke: Schema.String.annotate({
    description: "fired: the project's routine started. Otherwise a routine takes it later",
  }),
});

export const RepliesOutput = Schema.Struct({ requests: Requests });

export const TakenOutput = Schema.Struct({ requests: Requests });

export const ReplyOutput = Schema.Struct({ id: Schema.Int, replied: Schema.Boolean });

export const RoutineOutput = Schema.Struct({ registered: Schema.Boolean });

export const SchedulesOutput = Schema.Struct({ schedules: Schema.Array(ScheduleOutput) });
