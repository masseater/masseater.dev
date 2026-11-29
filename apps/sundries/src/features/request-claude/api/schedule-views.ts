import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import type { ScheduleRun, ScheduleView } from "@masseater.dev/portal-protocol";
import { Array as Arr, Clock, Effect, Option, pipe } from "effect";

import { SCHEDULES } from "#/shared/config/index.ts";

import { lastRuns } from "./claude-requests.ts";
import type { ClaudeRequest, RequestsDb } from "./claude-requests.ts";
import { nextRun } from "./schedules.ts";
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

const viewOf =
  ({ runs, now }: Readonly<{ runs: readonly ClaudeRequest[]; now: number }>) =>
  (schedule: Schedule): ScheduleView => ({
    id: schedule.id,
    name: schedule.name,
    description: schedule.description,
    cron: schedule.cron,
    timezone: schedule.timezone,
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
