import { failedAt } from "@masseater.dev/mcp-tool-call";
import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Cron, DateTime, Effect, Option, Result, pipe } from "effect";

import { SCHEDULES } from "#/shared/config/index.ts";
import type { ScheduleDefinition } from "#/shared/config/index.ts";

import type { NewRequest } from "./claude-requests.ts";

export type Schedule = ScheduleDefinition;

const failed = failedAt("schedules");

export const cronOf = (schedule: Schedule): Option.Option<Cron.Cron> =>
  Result.getSuccess(Cron.parse(schedule.cron, schedule.timezone));

export const nextRun = ({
  schedule,
  now,
}: Readonly<{ schedule: Schedule; now: number }>): Option.Option<number> =>
  Option.map(cronOf(schedule), (cron) => Cron.next(cron, now).getTime());

const slotLabel = (schedule: Schedule, slot: number): string =>
  pipe(
    DateTime.zoneMakeNamed(schedule.timezone),
    Option.map((timeZone) => DateTime.makeZonedUnsafe(slot, { timeZone })),
    Option.match({
      onNone: () => DateTime.formatIso(DateTime.makeUnsafe(slot)),
      onSome: DateTime.formatIsoZoned,
    }),
  );

const lineOf =
  (label: string) =>
  (value: string): string =>
    `${label}: ${value}`;

const textOf = (schedule: Schedule, slot: Option.Option<number>): string => {
  const planned = pipe(
    slot,
    Option.map((at) => slotLabel(schedule, at)),
    Option.map(lineOf("予定")),
    Option.toArray,
  );
  const model = pipe(
    Option.fromNullishOr(schedule.model),
    Option.map(lineOf("モデル")),
    Option.toArray,
  );
  const lines = [
    `定期タスク「${schedule.name}」(${schedule.id})`,
    ...planned,
    ...model,
    "",
    schedule.prompt,
  ];
  return Arr.join(lines, "\n");
};

export const requestOf = ({
  schedule,
  slot,
  sender,
}: Readonly<{ schedule: Schedule; slot: Option.Option<number>; sender: string }>): NewRequest => ({
  text: textOf(schedule, slot),
  sender,
  project: Option.fromNullishOr(schedule.project),
  scheduleId: Option.some(schedule.id),
  slot,
});

export const enabledSchedules: readonly Schedule[] = pipe(
  SCHEDULES,
  Arr.filter((schedule) => schedule.enabled),
);

export const findSchedule = (id: string): Effect.Effect<Schedule, UpstreamFailed> =>
  Arr.findFirst(SCHEDULES, (schedule) => schedule.id === id).pipe(
    Effect.fromOption,
    Effect.mapError(() => failed(`no schedule ${id}`)),
  );
