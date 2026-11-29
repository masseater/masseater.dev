import { AnalyticsEngine, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { ownerMcpAccess } from "@masseater.dev/cloudflare-account/owner-access";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import type {
  ClaudeRequestsRpc,
  ScheduleQueueRpc,
} from "@masseater.dev/exposure-protocol/claude-requests";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { MCP_URL, SERVER_NAME, SITE_HOST, TOOL_CALL_DATASET } from "./src/shared/config/index.ts";

const sundriesQueue = Effect.gen(function* sundriesQueue() {
  const sundries = yield* Workers.Worker.ref("Mcp", {
    stack: "masseater-dev-sundries",
    stage: "prod",
  });
  return {
    SCHEDULE_QUEUE: Workers.WorkerEntrypoint<ScheduleQueueRpc>(sundries, "ScheduleQueue"),
    SUNDRIES_REQUESTS: Workers.WorkerEntrypoint<ClaudeRequestsRpc>(sundries, "ClaudeRequests"),
  };
});

const worker = Effect.gen(function* worker() {
  const TOOL_CALLS = yield* AnalyticsEngine.Dataset("ToolCalls", { dataset: TOOL_CALL_DATASET });
  const access = yield* ownerMcpAccess({
    id: "McpAccess",
    name: `${PREFIX}access`,
    host: SITE_HOST,
    portalServerId: SERVER_NAME,
  });
  return yield* Workers.Worker("Mcp", {
    limits: { cpuMs: 200 },
    name: `${PREFIX}worker`,
    main: "./src/app/holon.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
    domain: SITE_HOST,
    workersDev: false,
    crons: ["* * * * *"],
    env: {
      TOOL_CALLS,
      ...access,
      ...(yield* sundriesQueue),
    },
  });
});

export type WorkerEnv = InferEnv<typeof worker>;

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    yield* worker;
    yield* requireAppPrefix;
    return { mcp: MCP_URL, toolCalls: TOOL_CALL_DATASET };
  }),
);
