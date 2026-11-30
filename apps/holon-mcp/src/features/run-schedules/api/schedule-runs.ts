import type {
  Dispatched,
  QueuedRun,
  QueuedSlot,
  ScheduleQueueRpc,
} from "@masseater.dev/exposure-protocol/claude-requests";
import { failedAt } from "@masseater.dev/mcp-tool-call";
import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { Context, Effect } from "effect";

export type ScheduleQueue = Omit<ScheduleQueueRpc, keyof Rpc.WorkerEntrypointBranded>;

export class ScheduleRuns extends Context.Service<ScheduleRuns, ScheduleQueue>()(
  "holon-mcp/features/run-schedules/api/schedule-runs/ScheduleRuns",
) {}

export type ScheduleBindings = Readonly<{ SCHEDULE_QUEUE: ScheduleQueue }>;

export type Register = (server: McpServer) => McpServer;

const failed = failedAt("schedule queue");

const called = <Value>(
  run: (queue: ScheduleQueue) => Promise<Value>,
): Effect.Effect<Value, UpstreamFailed, ScheduleRuns> =>
  Effect.gen(function* calledQueue() {
    const queue = yield* ScheduleRuns;
    return yield* Effect.tryPromise({ try: () => run(queue), catch: failed });
  });

export const queueSlots = (
  slots: readonly QueuedSlot[],
): Effect.Effect<Dispatched, UpstreamFailed, ScheduleRuns> =>
  called((queue) => queue.enqueue(slots));

export const lastRuns: Effect.Effect<readonly QueuedRun[], UpstreamFailed, ScheduleRuns> = called(
  (queue) => queue.lastRuns(),
);

export const runsOf = (
  scheduleId: string,
): Effect.Effect<readonly QueuedRun[], UpstreamFailed, ScheduleRuns> =>
  called((queue) => queue.runs(scheduleId));

export const provideRuns =
  (bindings: ScheduleBindings) =>
  <Value, Failure>(
    effect: Effect.Effect<Value, Failure, ScheduleRuns>,
  ): Effect.Effect<Value, Failure> =>
    Effect.provideService(effect, ScheduleRuns, bindings.SCHEDULE_QUEUE);
