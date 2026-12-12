import { writeRequestMetric } from "@r_masseater/workers-otel/analytics-engine";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Clock, Effect, Exit, Logger, Option, Predicate } from "effect";

import { APP_NAME } from "#/app-name.ts";
import { withCacheStore } from "#/cache-store.ts";
import type { CacheBindings } from "#/cache-store.ts";
import { sweep } from "#/sweep-entries/index.ts";

import { routed } from "./routes.ts";

/** @hime5 task-cache.cache.http-ok */
const HTTP_OK = 200;

/** @hime5 task-cache.cache.http-created */
const HTTP_CREATED = 201;

/** @hime5 task-cache.cache.http-not-found */
const HTTP_NOT_FOUND = 404;

/** @hime5 task-cache.cache.http-internal-error */
const HTTP_INTERNAL_ERROR = 500;

/** @hime5 task-cache.cache.zero */
const ZERO = 0;

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

const cacheStatusOf = (method: string, status: number): string => {
  if (method === "GET" && status === HTTP_OK) {
    return "hit";
  }
  if (method === "GET" && status === HTTP_NOT_FOUND) {
    return "miss";
  }
  if (method === "PUT" && (status === HTTP_OK || status === HTTP_CREATED)) {
    return "write";
  }
  return "other";
};

const botCategoryOf = (request: Request): string =>
  Option.fromNullishOr(request.headers.get("cf-bot-category")).pipe(Option.getOrElse(() => "none"));

const responseStatusOf = (exit: Exit.Exit<Response>): number =>
  Exit.match(exit, {
    onFailure: () => HTTP_INTERNAL_ERROR,
    onSuccess: ({ status }) => status,
  });

const recordFetchMetric = (
  context: Readonly<{ request: Request; env: CacheBindings; startedAt: number }>,
  exit: Exit.Exit<Response>,
): Effect.Effect<void> =>
  Effect.gen(function* recordMetric() {
    if (Predicate.isUndefined(context.env.REQUEST_METRICS)) {
      return;
    }
    const finishedAt = yield* Clock.currentTimeMillis;
    const status = responseStatusOf(exit);
    writeRequestMetric(context.env.REQUEST_METRICS, {
      service: APP_NAME,
      route: new URL(context.request.url).pathname,
      status,
      durationMs: Math.max(ZERO, finishedAt - context.startedAt),
      cacheStatus: cacheStatusOf(context.request.method, status),
      botCategory: botCategoryOf(context.request),
    });
  });

const timedFetch = (request: Request, env: CacheBindings): Effect.Effect<Response> =>
  Effect.gen(function* handleFetch() {
    const startedAt = yield* Clock.currentTimeMillis;
    return yield* routed(request).pipe(
      withCacheStore(env),
      Effect.onExit((exit) => recordFetchMetric({ request, env, startedAt }, exit)),
    );
  });

/** @internal */
export const fetchCache = (request: Request, env: CacheBindings): Promise<Response> =>
  runLogged(timedFetch(request, env));

/** @hime5 task-cache.cache.worker */
const worker: ExportedHandler<CacheBindings> = {
  fetch: (request, env) => fetchCache(request, env),
  scheduled: (_controller, env) => runLogged(sweep.pipe(withCacheStore(env))),
};

export default worker;
