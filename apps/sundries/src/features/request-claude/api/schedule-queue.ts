import type {
  Dispatched,
  QueuedRun,
  QueuedSlot,
} from "@masseater.dev/exposure-protocol/claude-requests";
import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Clock, Duration, Effect, Option, pipe } from "effect";

import { enqueueSlots, lastRuns, listed, waitingProjects } from "./claude-requests.ts";
import type { ClaudeRequest, NewRequest, Requests, RequestsDb } from "./claude-requests.ts";
import { wakeProject } from "./claude-routine.ts";
import type { RoutineService, Woken } from "./claude-routine.ts";

const REWAKE_MINUTES = 10;
const REWAKE = Duration.toMillis(Duration.minutes(REWAKE_MINUTES));
const NO_PROJECT = "-";

const requestOf = (slot: QueuedSlot): NewRequest => ({
  text: slot.text,
  sender: slot.sender,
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

export const queueSlots = Effect.fn("queueSlots")(function* queueSlots(
  slots: readonly QueuedSlot[],
): Effect.fn.Return<Dispatched, UpstreamFailed, RequestsDb | RoutineService> {
  const now = yield* Clock.currentTimeMillis;
  const queued = yield* enqueueSlots(pipe(slots, Arr.map(requestOf)));
  const projects = yield* waitingProjects(now - REWAKE);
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

export const lastScheduleRuns = runsOf(lastRuns);

export const scheduleRuns = (
  scheduleId: string,
): Effect.Effect<readonly QueuedRun[], UpstreamFailed, RequestsDb> =>
  pipe(listed({ from: Option.none(), schedule: Option.some(scheduleId) }), runsOf);
