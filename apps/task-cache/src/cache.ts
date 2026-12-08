import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Logger } from "effect";

import { CacheStore, cacheStoreOf } from "#/cache-store.ts";
import type { CacheBindings } from "#/cache-store.ts";
import { sweep } from "#/sweep-entries/index.ts";

import { routed } from "./routes.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

/** @hime5 task-cache.cache.worker */
const worker: ExportedHandler<CacheBindings> = {
  fetch: (request, env) => {
    const store = cacheStoreOf(env);
    return runLogged(routed(request).pipe(Effect.provideService(CacheStore, store)));
  },
  scheduled: (_controller, env) => {
    const store = cacheStoreOf(env);
    return runLogged(sweep.pipe(Effect.provideService(CacheStore, store)));
  },
};

export default worker;
