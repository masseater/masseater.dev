import { AnalyticsEngine, R2, Website, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { authSite } from "@masseater.dev/cloudflare-account/auth-site";
import { JAPAN_BUCKET_HINT, JAPAN_PLACEMENT } from "@masseater.dev/cloudflare-account/japan";
import { japanDatabase } from "@masseater.dev/cloudflare-account/japan-database";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { RemovalPolicy, Stack } from "alchemy";
import { map } from "alchemy/Output";
import { Effect, Option } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/shared/config/app-name.ts";
import {
  MCP_URL,
  PUBLISH_CRON,
  PUBLIC_APP,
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

const SITE_DOMAINS = [{ name: SITE_HOST }];

const pages = Effect.fn("pages")(function* pages(site: Site) {
  return yield* R2.Bucket("Pages", {
    locationHint: JAPAN_BUCKET_HINT,
    domains: site.domain.pipe(map(() => SITE_DOMAINS)),
  }).pipe(RemovalPolicy.protect());
});

const publicApp = Website.StaticSite("PublicApp", {
  command: "vp build --mode public",
  outdir: "dist/public",
  logpush: true,
  workersDev: false,
  routes: [{ pattern: `${SITE_HOST}${PUBLIC_APP.base}/*`, zoneName: ZONE_NAME }],
});

const publisher = Effect.fn("publisher")(function* publisher(DB: Database, site: Site) {
  const PAGES = yield* pages(site);
  return yield* Workers.Worker("Publisher", {
    limits: { cpuMs: 10_000 },
    main: "./src/app/publisher.ts",
    logpush: true,
    placement: JAPAN_PLACEMENT,
    workersDev: false,
    crons: [PUBLISH_CRON],
    env: { CF_BEACON_TOKEN, DB, PAGES },
  });
});

export type PublisherEnv = InferEnv<ReturnType<typeof publisher>>;

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const DB = yield* database;
    const site = yield* web(DB);
    yield* publicApp;
    yield* publisher(DB, site);
    yield* requireAppPrefix;
    return { url: `https://${SITE_HOST}`, mcp: MCP_URL, toolCalls: TOOL_CALL_DATASET };
  }),
);
