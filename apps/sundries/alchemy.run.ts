import { AnalyticsEngine, CloudflareEnvironment, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { ownerMcpAccess } from "@masseater.dev/cloudflare-account/owner-access";
import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { upstreams } from "./alchemy.upstreams.ts";
import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { MCP_URL, SERVER_NAME, SITE_HOST, TOOL_CALL_DATASET } from "./src/config/index.ts";

/** @hime5 sundries.alchemy.run.owner-access */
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

/** @hime5 sundries.alchemy.run.worker */
const worker = Effect.gen(function* worker() {
  const TOOL_CALLS = yield* AnalyticsEngine.Dataset("ToolCalls", { dataset: TOOL_CALL_DATASET });
  return yield* Workers.Worker("Mcp", {
    limits: { cpuMs: 200 },
    compatibility: { flags: ["global_fetch_strictly_public"] },
    name: `${PREFIX}worker`,
    main: "./src/sundries.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
    domain: SITE_HOST,
    workersDev: false,
    env: {
      TOOL_CALLS,
      AI: Workers.AI(),
      ...(yield* ownerAccess),
      ...(yield* upstreams),
    },
  });
});

export type WorkerEnv = InferEnv<typeof worker>;

/** @hime5 sundries.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.1, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    yield* worker;
    yield* requireAppPrefix;
    return { mcp: MCP_URL, toolCalls: TOOL_CALL_DATASET };
  }),
);
