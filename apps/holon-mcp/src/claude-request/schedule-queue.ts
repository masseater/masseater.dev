import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Effect, Option, pipe } from "effect";

import type { Dispatched, QueuedRun, QueuedSlot } from "#/claude-request/schedule-slot.ts";

import { enqueueSlots, lastRuns, listed } from "./claude-requests.ts";
import type { ClaudeRequest, NewRequest, Requests, RequestsDb } from "./claude-requests.ts";
import { projectsDue, wakeProject } from "./claude-routine.ts";
import type { RoutineService, Woken } from "./claude-routine.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 holon-mcp.schedule-queue.no-project */
const NO_PROJECT = "-";

const requestOf = (slot: QueuedSlot): NewRequest => ({
  text: slot.text,
  sender: slot.sender,
  declared: Option.none(),
  project: Option.fromNullishOr(slot.project),
  scheduleId: Option.some(slot.scheduleId),
  slot: Option.fromNullishOr(slot.slot),
});

const wakeLabel =
  (project: Option.Option<string>) =>
  (woke: Woken): string =>
    `${Option.getOrElse(project, () => NO_PROJECT)}:${woke}`;

const wakeWaiting = (
  project: Option.Option<string>,
): Effect.Effect<string, never, RequestsDb | RoutineService> =>
  wakeProject(project).pipe(Effect.map(wakeLabel(project)));

export const queueSlots = Effect.fn(function* queueSlots(
  slots: readonly QueuedSlot[],
): Effect.fn.Return<Dispatched, UpstreamFailed, RequestsDb | RoutineService> {
  const queued = yield* enqueueSlots(pipe(slots, Arr.map(requestOf)));
  const projects = yield* projectsDue;
  const woken = yield* Effect.forEach(projects, wakeWaiting, { concurrency: 1 });
  return { queued, woken };
});

const runOf = (request: ClaudeRequest): Option.Option<QueuedRun> =>
  Option.map(Option.fromNullishOr(request.scheduleId), (scheduleId) => ({
    id: request.id,
    scheduleId,
    slot: request.slot,
    createdAt: request.createdAt,
    takenAt: request.takenAt,
    repliedAt: request.repliedAt,
    threadUrl: request.threadUrl,
    reply: request.reply,
  }));

const runsOf = (
  requests: Requests,
): Effect.Effect<readonly QueuedRun[], UpstreamFailed, RequestsDb> =>
  requests.pipe(Effect.map((rows) => pipe(rows, Arr.map(runOf), Arr.getSomes)));

/** @hime5 holon-mcp.schedule-queue.last-schedule-runs */
export const lastScheduleRuns = runsOf(lastRuns);

export const scheduleRuns = (
  scheduleId: string,
): Effect.Effect<readonly QueuedRun[], UpstreamFailed, RequestsDb> =>
  pipe(listed({ from: Option.none(), schedule: Option.some(scheduleId) }), runsOf);
