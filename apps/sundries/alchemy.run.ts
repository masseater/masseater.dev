import { AnalyticsEngine, CloudflareEnvironment, D1, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { JAPAN_DATABASE_HINT, JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { ownerMcpAccess } from "@masseater.dev/cloudflare-account/owner-access";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { RemovalPolicy, Stack } from "alchemy";
import { Effect } from "effect";

import { upstreams } from "./alchemy.upstreams.ts";
import { APP_NAME, PREFIX, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { MCP_URL, SERVER_NAME, SITE_HOST, TOOL_CALL_DATASET } from "./src/shared/config/index.ts";

const ownerAccess = Effect.gen(function* ownerAccess() {
  const { accountId } = yield* yield* CloudflareEnvironment;
  const access = yield* ownerMcpAccess({
    id: "McpAccess",
    name: `${PREFIX}access`,
    host: SITE_HOST,
    portalServerId: SERVER_NAME,
  });
  return { CLOUDFLARE_ACCOUNT_ID: accountId, ...access };
});

const worker = Effect.gen(function* worker() {
  const TOOL_CALLS = yield* AnalyticsEngine.Dataset("ToolCalls", { dataset: TOOL_CALL_DATASET });
  const CLAUDE_REQUESTS = yield* D1.Database("ClaudeRequestsJapan", {
    primaryLocationHint: JAPAN_DATABASE_HINT,
    migrations: "./migrations",
  }).pipe(RemovalPolicy.retain());
  return yield* Workers.Worker("Mcp", {
    limits: { cpuMs: 200 },
    compatibility: { flags: ["global_fetch_strictly_public"] },
    name: `${PREFIX}worker`,
    main: "./src/app/sundries.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
    domain: SITE_HOST,
    workersDev: false,
    env: {
      TOOL_CALLS,
      CLAUDE_REQUESTS,
      AI: Workers.AI(),
      ...(yield* ownerAccess),
      ...(yield* upstreams),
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
