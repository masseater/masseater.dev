import type {
  ScheduleDetailSchema,
  ScheduleViewSchema,
  SchedulesRpc,
} from "@masseater.dev/portal-protocol";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Effect, Logger, Option } from "effect";

import { provideRequests } from "#/claude-request/index.ts";
import { scheduleDetail, scheduleViews } from "#/run-schedules/index.ts";

type ScheduleDetail = typeof ScheduleDetailSchema.Type;
type ScheduleView = typeof ScheduleViewSchema.Type;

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
