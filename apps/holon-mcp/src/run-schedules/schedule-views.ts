import type { failedAt } from "@masseater.dev/mcp-tool-call";
import type { ScheduleDetailSchema, ScheduleViewSchema } from "@masseater.dev/portal-protocol";
import {
  Array as Arr,
  Clock,
  Cron,
  Effect,
  Iterable,
  Option,
  Order,
  String as Str,
  pipe,
} from "effect";

import { lastScheduleRuns, scheduleRuns } from "#/claude-request/index.ts";
import type { QueuedRun, Services } from "#/claude-request/index.ts";
import { Schedules } from "#/config/index.ts";

import { cronOf, nextRun } from "./schedules.ts";
import type { Schedule } from "./schedules.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;
type ScheduleDetail = typeof ScheduleDetailSchema.Type;
type ScheduleRun = (typeof ScheduleDetailSchema.Type)["runs"][number];
type ScheduleView = typeof ScheduleViewSchema.Type;

const runOf = (request: QueuedRun): ScheduleRun => ({
  id: request.id,
  slot: request.slot,
  createdAt: request.createdAt,
  takenAt: request.takenAt,
  repliedAt: request.repliedAt,
  threadUrl: request.threadUrl,
  reply: request.reply,
});

/** @hime5 holon-mcp.schedule-views.clock-digits */
const CLOCK_DIGITS = 2;

/** @hime5 holon-mcp.schedule-views.recent-runs */
const RECENT_RUNS = 10;

/** @hime5 holon-mcp.schedule-views.upcoming-runs */
const UPCOMING_RUNS = 3;

const clock = (value: number): string => Str.padStart(CLOCK_DIGITS, "0")(`${value}`);

const numbersOf = (values: ReadonlySet<number>): readonly number[] =>
  pipe(
    Arr.fromIterable(values),
    Arr.sortWith((value: number) => value, Order.Number),
  );

const timesOf = (cron: Cron.Cron): readonly string[] =>
  pipe(
    numbersOf(cron.hours),
    Arr.flatMap((hour) =>
      pipe(
        numbersOf(cron.minutes),
        Arr.map((minute) => `${clock(hour)}:${clock(minute)}`),
      ),
    ),
  );

const viewOf =
  ({ runs, now }: Readonly<{ runs: readonly QueuedRun[]; now: number }>) =>
  (schedule: Schedule): ScheduleView => ({
    id: schedule.id,
    name: schedule.name,
    description: schedule.description,
    cron: schedule.cron,
    timezone: schedule.timezone,
    times: pipe(cronOf(schedule), Option.map(timesOf), Option.getOrElse(Arr.empty)),
    weekdays: pipe(
      cronOf(schedule),
      Option.map(({ weekdays }) => numbersOf(weekdays)),
      Option.getOrElse(Arr.empty),
    ),
    project: Option.getOrNull(Option.fromNullishOr(schedule.project)),
    model: Option.getOrNull(Option.fromNullishOr(schedule.model)),
    prompt: schedule.prompt,
    nextRun: Option.getOrNull(nextRun({ schedule, now })),
    lastRun: pipe(
      runs,
      Arr.findFirst((run) => run.scheduleId === schedule.id),
      Option.map(runOf),
      Option.getOrNull,
    ),
  });

/** @hime5 holon-mcp.schedule-views.schedule-views */
export const scheduleViews: Effect.Effect<readonly ScheduleView[], UpstreamFailed, Services> =
  Effect.all([Schedules, lastScheduleRuns, Clock.currentTimeMillis], { concurrency: 1 }).pipe(
    Effect.map(([schedules, runs, now]) => pipe(schedules, Arr.map(viewOf({ runs, now })))),
  );

const upcoming = ({
  schedule,
  now,
}: Readonly<{ schedule: Schedule; now: number }>): readonly number[] =>
  pipe(
    cronOf(schedule),
    Option.map((cron) =>
      pipe(
        Cron.sequence(cron, now),
        Iterable.take(UPCOMING_RUNS),
        Iterable.map((date) => date.getTime()),
        Arr.fromIterable,
      ),
    ),
    Option.getOrElse(Arr.empty),
  );

/** @hime5 holon-mcp.schedule-views.detail-parts */
type DetailParts = Readonly<{
  schedule: Schedule;
  view: ScheduleView;
  requests: readonly QueuedRun[];
  now: number;
}>;

const detailOf = ({ schedule, view, requests, now }: DetailParts): ScheduleDetail => ({
  ...view,
  nextRuns: upcoming({ schedule, now }),
  runs: pipe(requests, Arr.take(RECENT_RUNS), Arr.map(runOf)),
});

export const scheduleDetail = (
  id: string,
): Effect.Effect<Option.Option<ScheduleDetail>, UpstreamFailed, Services> =>
  Effect.all([Schedules, scheduleViews, scheduleRuns(id), Clock.currentTimeMillis], {
    concurrency: 1,
  }).pipe(
    Effect.map(([schedules, views, requests, now]) =>
      Option.all({
        schedule: Arr.findFirst(schedules, (schedule) => schedule.id === id),
        view: Arr.findFirst(views, (view) => view.id === id),
      }).pipe(Option.map(({ schedule, view }) => detailOf({ schedule, view, requests, now }))),
    ),
  );
