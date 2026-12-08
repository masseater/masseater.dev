import { mcpWorker } from "@masseater.dev/mcp-tool-call";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Logger } from "effect";

import { provideRequests } from "#/claude-request/index.ts";
import type { RequestBindings } from "#/claude-request/index.ts";
import { MCP_PATH } from "#/config/index.ts";
import type { AppEnv } from "#/config/index.ts";
import { serveMcp } from "#/mcp/index.ts";
import { dispatchSchedules } from "#/run-schedules/index.ts";

export { ClaudeRequests } from "./claude-requests.ts";
export { Schedules } from "./schedules.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

const dispatch = (env: RequestBindings): Promise<void> =>
  runLogged(
    dispatchSchedules.pipe(
      Effect.flatMap((outcome) =>
        Effect.logInfo("schedules.dispatched").pipe(Effect.annotateLogs(outcome)),
      ),
      Effect.catchCause((cause) => Effect.logError("schedules.dispatch_failed", cause)),
      provideRequests(env),
    ),
  );

export default {
  ...mcpWorker({ routes: { [MCP_PATH]: serveMcp } }),
  scheduled: (_controller: ScheduledController, env: AppEnv): Promise<void> => dispatch(env),
} satisfies ExportedHandler<AppEnv>;
