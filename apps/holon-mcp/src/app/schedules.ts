import type { ScheduleDetail, ScheduleView, SchedulesRpc } from "@masseater.dev/portal-protocol";
import { runner } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Effect, Logger, Option } from "effect";

import { scheduleDetail, scheduleViews } from "#/features/run-schedules/index.ts";
import { provideRequests } from "#/shared/claude-request/index.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

export class Schedules extends WorkerEntrypoint implements SchedulesRpc {
  public list(): Promise<readonly ScheduleView[]> {
    return runLogged(
      scheduleViews.pipe(
        Effect.orDie,
        provideRequests(this.env),
        Effect.annotateLogs({ entrypoint: this.ctx.props }),
      ),
    );
  }

  public get(id: string): Promise<ScheduleDetail | null> {
    return runLogged(
      scheduleDetail(id).pipe(
        Effect.map(Option.getOrNull),
        Effect.orDie,
        provideRequests(this.env),
        Effect.annotateLogs({ entrypoint: this.ctx.props }),
      ),
    );
  }
}
