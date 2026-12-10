import { Schema } from "effect";

/** @hime5 portal-protocol.schedules.run-schema */
export const ScheduleRunSchema = Schema.Struct({
  id: Schema.Finite,
  slot: Schema.NullOr(Schema.Finite),
  createdAt: Schema.Finite,
  takenAt: Schema.NullOr(Schema.Finite),
  repliedAt: Schema.NullOr(Schema.Finite),
  threadUrl: Schema.NullOr(Schema.String),
  reply: Schema.NullOr(Schema.String),
});

export type ScheduleRun = typeof ScheduleRunSchema.Type;

/** @hime5 portal-protocol.schedules.schedule-fields */
const scheduleFields = {
  id: Schema.String,
  name: Schema.String,
  description: Schema.String,
  cron: Schema.String,
  timezone: Schema.String,
  times: Schema.Array(Schema.String),
  weekdays: Schema.Array(Schema.Finite),
  project: Schema.NullOr(Schema.String),
  model: Schema.NullOr(Schema.String),
  prompt: Schema.String,
  nextRun: Schema.NullOr(Schema.Finite),
  lastRun: Schema.NullOr(ScheduleRunSchema),
};

/** @hime5 portal-protocol.schedules.view-schema */
export const ScheduleViewSchema = Schema.Struct(scheduleFields);

export type ScheduleView = typeof ScheduleViewSchema.Type;

/** @hime5 portal-protocol.schedules.detail-schema */
export const ScheduleDetailSchema = Schema.Struct({
  ...scheduleFields,
  nextRuns: Schema.Array(Schema.Finite),
  runs: Schema.Array(ScheduleRunSchema),
});

export type ScheduleDetail = typeof ScheduleDetailSchema.Type;

/** @hime5 portal-protocol.schedules.rpc */
export interface SchedulesRpc extends Rpc.WorkerEntrypointBranded {
  list: () => Promise<readonly ScheduleView[]>;
  get: (id: string) => Promise<ScheduleDetail | null>;
}
