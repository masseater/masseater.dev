import { AnalyticsEngine, D1, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { JAPAN_DATABASE_HINT, JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { ownerMcpAccess } from "@masseater.dev/cloudflare-account/owner-access";
import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import type { ClaudeRoutine } from "@masseater.dev/repositories/credential-broker";
import { RemovalPolicy, Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { MCP_URL, SERVER_NAME, SITE_HOST, TOOL_CALL_DATASET } from "./src/config/index.ts";

/** @hime5 holon-mcp.alchemy.run.routine */
const routine = Effect.gen(function* routine() {
  const broker = yield* Workers.Worker.ref("CredentialBroker", {
    stack: "masseater-dev-credential-broker",
    stage: "prod",
  });
  return Workers.WorkerEntrypoint<ClaudeRoutine>(broker, "ClaudeRoutine");
});

/** @hime5 holon-mcp.alchemy.run.worker */
const worker = Effect.gen(function* worker() {
  const TOOL_CALLS = yield* AnalyticsEngine.Dataset("ToolCalls", { dataset: TOOL_CALL_DATASET });
  const CLAUDE_REQUESTS = yield* D1.Database("ClaudeRequests", {
    name: `${PREFIX}claude-requests`,
    clone: { name: "masseater-dev-sundries-ClaudeRequestsJapan-prod-tgzbx22x7qz3e6r2" },
    primaryLocationHint: JAPAN_DATABASE_HINT,
    migrations: "./migrations",
  }).pipe(RemovalPolicy.protect());
  const access = yield* ownerMcpAccess({
    id: "McpAccess",
    name: `${PREFIX}access`,
    host: SITE_HOST,
    portalServerId: SERVER_NAME,
  });
  return yield* Workers.Worker("Mcp", {
    limits: { cpuMs: 200 },
    name: `${PREFIX}worker`,
    main: "./src/holon.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
    domain: SITE_HOST,
    workersDev: false,
    crons: ["* * * * *"],
    env: {
      TOOL_CALLS,
      CLAUDE_REQUESTS,
      CLAUDE_ROUTINE: yield* routine,
      ...access,
    },
  });
});

export type WorkerEnv = InferEnv<typeof worker>;

/** @hime5 holon-mcp.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.05, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    yield* worker;
    yield* requireAppPrefix;
    return { mcp: MCP_URL, toolCalls: TOOL_CALL_DATASET };
  }),
);
