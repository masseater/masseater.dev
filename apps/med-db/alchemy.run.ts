import { AnalyticsEngine, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { authSite } from "@masseater.dev/cloudflare-account/auth-site";
import { JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { japanDatabase } from "@masseater.dev/cloudflare-account/japan-database";
import { publicSiteBucket } from "@masseater.dev/cloudflare-account/public-site-bucket";
import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Effect, Option } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/shared/config/app-name.ts";
import {
  MCP_URL,
  PUBLISH_CRON,
  SITE_HOST,
  TOOL_CALL_DATASET,
  WORKER_PATHS,
  ZONE_NAME,
} from "./src/shared/config/index.ts";

const CF_BEACON_TOKEN = "ad561fe157a84abb89c547d547524e9f";

const database = japanDatabase("DB", { migrations: "./drizzle", name: Option.none() });

type Database = Effect.Success<typeof database>;

const web = Effect.fn("web")(function* web(DB: Database) {
  const TOOL_CALLS = yield* AnalyticsEngine.Dataset("ToolCalls", { dataset: TOOL_CALL_DATASET });
  return yield* authSite({
    domain: SITE_HOST,
    serving: { kind: "paths", zoneName: ZONE_NAME, paths: WORKER_PATHS },
    name: Option.none(),
    cpuMs: 3500,
    bindings: { CF_BEACON_TOKEN, DB, TOOL_CALLS },
  });
});

export type WebEnv = InferEnv<ReturnType<typeof web>>;

type Site = Effect.Success<ReturnType<typeof web>>;

const publisher = Effect.fn("publisher")(function* publisher(DB: Database, site: Site) {
  const { bucket: PAGES, tags } = yield* publicSiteBucket("Pages", {
    hosts: [SITE_HOST],
    after: site.domain,
  });
  return yield* Workers.Worker("Publisher", {
    limits: { cpuMs: 1000 },
    main: "./src/app/publisher.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
    workersDev: false,
    crons: [PUBLISH_CRON],
    tags,
    env: { DB, PAGES, WEB: Workers.WorkerEntrypoint(site) },
  });
});

export type PublisherEnv = InferEnv<ReturnType<typeof publisher>>;

const SAMPLING = { traceSampleRate: 0.1, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    const DB = yield* database;
    const site = yield* web(DB);
    yield* publisher(DB, site);
    yield* requireAppPrefix;
    return { url: `https://${SITE_HOST}`, mcp: MCP_URL, toolCalls: TOOL_CALL_DATASET };
  }),
);
