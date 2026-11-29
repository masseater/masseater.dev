import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import type { ScheduleDetail, ScheduleRun, ScheduleView } from "@masseater.dev/portal-protocol";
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

import { SCHEDULES } from "#/shared/config/index.ts";

import { lastRuns, listed } from "./claude-requests.ts";
import type { ClaudeRequest, RequestsDb } from "./claude-requests.ts";
import { cronOf, nextRun } from "./schedules.ts";
import type { Schedule } from "./schedules.ts";

const runOf = (request: ClaudeRequest): ScheduleRun => ({
  id: request.id,
  slot: request.slot,
  createdAt: request.createdAt,
  takenAt: request.takenAt,
  repliedAt: request.repliedAt,
  threadUrl: request.threadUrl,
  reply: request.reply,
});

const CLOCK_DIGITS = 2;
const RECENT_RUNS = 10;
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
  ({ runs, now }: Readonly<{ runs: readonly ClaudeRequest[]; now: number }>) =>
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
    enabled: schedule.enabled,
    nextRun: pipe(
      nextRun({ schedule, now }),
      Option.filter(() => schedule.enabled),
      Option.getOrNull,
    ),
    lastRun: pipe(
      runs,
      Arr.findFirst((run) => run.scheduleId === schedule.id),
      Option.map(runOf),
      Option.getOrNull,
    ),
  });

export const scheduleViews: Effect.Effect<readonly ScheduleView[], UpstreamFailed, RequestsDb> =
  Effect.all([lastRuns, Clock.currentTimeMillis], { concurrency: 1 }).pipe(
    Effect.map(([runs, now]) => pipe(SCHEDULES, Arr.map(viewOf({ runs, now })))),
  );

const upcoming = ({
  schedule,
  now,
}: Readonly<{ schedule: Schedule; now: number }>): readonly number[] =>
  pipe(
    cronOf(schedule),
    Option.filter(() => schedule.enabled),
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

type DetailParts = Readonly<{
  schedule: Schedule;
  view: ScheduleView;
  requests: readonly ClaudeRequest[];
  now: number;
}>;

const detailOf = ({ schedule, view, requests, now }: DetailParts): ScheduleDetail => ({
  ...view,
  nextRuns: upcoming({ schedule, now }),
  runs: pipe(requests, Arr.take(RECENT_RUNS), Arr.map(runOf)),
});

export const scheduleDetail = (
  id: string,
): Effect.Effect<Option.Option<ScheduleDetail>, UpstreamFailed, RequestsDb> =>
  Effect.all(
    [
      scheduleViews,
      listed({ from: Option.none(), schedule: Option.some(id) }),
      Clock.currentTimeMillis,
    ],
    { concurrency: 1 },
  ).pipe(
    Effect.map(([views, requests, now]) =>
      Option.all({
        schedule: Arr.findFirst(SCHEDULES, (schedule) => schedule.id === id),
        view: Arr.findFirst(views, (view) => view.id === id),
      }).pipe(Option.map(({ schedule, view }) => detailOf({ schedule, view, requests, now }))),
    ),
  );
