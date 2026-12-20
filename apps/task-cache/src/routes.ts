import { Effect, Option } from "effect";

import { admitsWriter } from "#/admit-caller/index.ts";
import { limited } from "#/cache-store.ts";
import type { CacheStore } from "#/cache-store.ts";
import { isPublic } from "#/entry/index.ts";
import type { Malformed } from "#/malformed.ts";
import { STATUS, status } from "#/responses.ts";
import { bodyOf, routeOf } from "#/route.ts";
import type { Routed } from "#/route.ts";
import { fetchEntries, readBlob, storeEntry } from "#/serve-entries/index.ts";
import { spendUpload } from "#/spending/index.ts";
import type { StoreFailed } from "#/store-failed.ts";

/**
 * @hime5 task-cache.routes.fetch
 * @internal
 */
export const FETCH = "POST fetch";

/**
 * @hime5 task-cache.routes.store
 * @internal
 */
export const STORE = "POST store";

/** @hime5 task-cache.routes.blob */
const BLOB = "GET blob";

/** @hime5 task-cache.routes.no-type */
const NO_TYPE = "";

/** @hime5 task-cache.routes.unknown-caller */
const UNKNOWN_CALLER = "unknown";

const stored = Effect.fn(function* stored(request: Request, route: Routed) {
  const admitted = yield* admitsWriter(request, route);
  if (!admitted) {
    return status(STATUS.unauthorized);
  }
  const affordable = yield* spendUpload;
  if (!affordable) {
    return status(STATUS.tooMany);
  }
  const body = yield* bodyOf(request);
  if (Option.isNone(body)) {
    return status(STATUS.tooLarge);
  }
  return yield* storeEntry({
    namespace: route.namespace,
    contentType: request.headers.get("content-type") ?? NO_TYPE,
    body: body.value,
  });
});

const fetched = Effect.fn(function* fetched(request: Request, route: Routed) {
  const open = yield* isPublic(route.namespace);
  if (!open) {
    return status(STATUS.notFound);
  }
  const body = yield* bodyOf(request);
  if (Option.isNone(body)) {
    return status(STATUS.tooLarge);
  }
  return yield* fetchEntries(route.namespace, body.value, new URL(request.url).origin);
});

const blobRead = Effect.fn(function* blobRead(_request: Request, route: Routed) {
  const open = yield* isPublic(route.namespace);
  if (!open || Option.isNone(route.blob)) {
    return status(STATUS.notFound);
  }
  return yield* readBlob(route.namespace, route.blob.value);
});

/** @hime5 task-cache.routes.handlers */
const HANDLERS: ReadonlyMap<
  string,
  (request: Request, route: Routed) => Effect.Effect<Response, Malformed | StoreFailed, CacheStore>
> = new Map([
  [FETCH, fetched],
  [STORE, stored],
  [BLOB, blobRead],
]);

const failed =
  (code: number) =>
  (failure: unknown): Effect.Effect<Response> =>
    Effect.logWarning("cache.request_failed", failure).pipe(Effect.as(status(code)));

const answered = (
  response: Effect.Effect<Response, Malformed | StoreFailed, CacheStore>,
): Effect.Effect<Response, never, CacheStore> =>
  response.pipe(
    Effect.catchTags({
      Malformed: failed(STATUS.badRequest),
      StoreFailed: failed(STATUS.serverError),
    }),
  );

const flooded = (request: Request): Effect.Effect<boolean, never, CacheStore> =>
  limited(request.headers.get("cf-connecting-ip") ?? UNKNOWN_CALLER);

export const routed = Effect.fn(function* routed(request: Request) {
  const route = routeOf(request);
  if (Option.isNone(route)) {
    return status(STATUS.notFound);
  }
  const handler = Option.fromNullishOr(HANDLERS.get(route.value.action));
  if (Option.isNone(handler)) {
    return status(STATUS.notFound);
  }
  const over = yield* flooded(request);
  if (over) {
    return status(STATUS.tooMany);
  }
  return yield* answered(handler.value(request, route.value));
});
