import type {
  Dispatched,
  QueuedRun,
  QueuedSlot,
  ScheduleQueueRpc,
} from "@masseater.dev/exposure-protocol/claude-requests";
import { runner } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Effect, Logger } from "effect";

import {
  lastScheduleRuns,
  provideRequests,
  queueSlots,
  scheduleRuns,
} from "#/features/request-claude/index.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

export class ScheduleQueue extends WorkerEntrypoint implements ScheduleQueueRpc {
  public enqueue(slots: readonly QueuedSlot[]): Promise<Dispatched> {
    return runLogged(
      queueSlots(slots).pipe(
        Effect.orDie,
        provideRequests(this.env),
        Effect.annotateLogs({ entrypoint: this.ctx.props }),
      ),
    );
  }

  public lastRuns(): Promise<readonly QueuedRun[]> {
    return runLogged(
      lastScheduleRuns.pipe(
        Effect.orDie,
        provideRequests(this.env),
        Effect.annotateLogs({ entrypoint: this.ctx.props }),
      ),
    );
  }

  public runs(scheduleId: string): Promise<readonly QueuedRun[]> {
    return runLogged(
      scheduleRuns(scheduleId).pipe(
        Effect.orDie,
        provideRequests(this.env),
        Effect.annotateLogs({ entrypoint: this.ctx.props }),
      ),
    );
  }
}
