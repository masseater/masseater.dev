import { mcpWorker } from "@masseater.dev/mcp-tool-call";
import { runner } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { Effect, Logger } from "effect";

import { serveMcp } from "#/app/mcp/index.ts";
import { dispatchSchedules, provideRuns } from "#/features/run-schedules/index.ts";
import type { ScheduleBindings } from "#/features/run-schedules/index.ts";
import { MCP_PATH } from "#/shared/config/index.ts";
import type { AppEnv } from "#/shared/config/index.ts";

export { ClaudeRequests } from "./claude-requests.ts";
export { Schedules } from "./schedules.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

const dispatch = (env: ScheduleBindings): Promise<void> =>
  runLogged(
    dispatchSchedules.pipe(
      Effect.flatMap((outcome) =>
        Effect.logInfo("schedules.dispatched").pipe(Effect.annotateLogs(outcome)),
      ),
      Effect.catchCause((cause) => Effect.logError("schedules.dispatch_failed", cause)),
      provideRuns(env),
    ),
  );

export default {
  ...mcpWorker({ routes: { [MCP_PATH]: serveMcp } }),
  scheduled: (_controller: ScheduledController, env: AppEnv): Promise<void> => dispatch(env),
} satisfies ExportedHandler<AppEnv>;
