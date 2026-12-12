import { Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { website } from "@masseater.dev/plover/stack";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { storage } from "./alchemy.storage.ts";
import { backgroundWorkers, mcpAccess } from "./alchemy.workers.ts";
import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { MCP_URL, SITE_HOST, TOOL_CALL_DATASET } from "./src/config/index.ts";

/** @hime5 watashi-mcp.alchemy.run.web */
const web = Effect.gen(function* web() {
  const { DB, TOOL_CALLS, CONVERSATIONS, CONVERSATION_UPLOADS } = yield* storage;
  yield* backgroundWorkers({ DB, CONVERSATIONS });
  const access = yield* mcpAccess;
  const site = yield* website("Web", {
    limits: { cpuMs: 1600 },
    name: `${PREFIX}web`,
    placement: JAPAN_PLACEMENT,
    domain: SITE_HOST,
    workersDev: false,
    env: {
      DB,
      TOOL_CALLS,
      CONVERSATIONS,
      CONVERSATION_UPLOADS,
      AI: Workers.AI(),
      ...access,
    },
  });
  return site;
});

export type WebEnv = InferEnv<typeof web>;

/** @hime5 watashi-mcp.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.05, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    const site = yield* web;
    yield* requireAppPrefix;
    return { url: site.url, mcp: MCP_URL, toolCalls: TOOL_CALL_DATASET };
  }),
);
