import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Logger } from "effect";

import { withCacheStore } from "#/cache-store.ts";
import type { CacheBindings } from "#/cache-store.ts";
import { sweep } from "#/sweep-entries/index.ts";

import { routed } from "./routes.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

/** @hime5 task-cache.cache.worker */
const worker: ExportedHandler<CacheBindings> = {
  fetch: (request, env) => runLogged(routed(request).pipe(withCacheStore(env))),
  scheduled: (_controller, env) => runLogged(sweep.pipe(withCacheStore(env))),
};

export default worker;
