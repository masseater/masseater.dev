import { Effect, Option } from "effect";

import { bodyOf, routeOf } from "#/app/route.ts";
import type { Routed } from "#/app/route.ts";
import { admitsWriter } from "#/features/admit-caller/index.ts";
import { fetchEntries, readBlob, storeEntry } from "#/features/serve-entries/index.ts";
import { isPublic } from "#/shared/entry/index.ts";
import { limited } from "#/shared/lib/cache-store.ts";
import type { CacheStore } from "#/shared/lib/cache-store.ts";
import type { Malformed } from "#/shared/lib/malformed.ts";
import { STATUS, status } from "#/shared/lib/responses.ts";
import type { StoreFailed } from "#/shared/lib/store-failed.ts";
import { spendUpload } from "#/shared/spending/index.ts";

/** @hime5 task-cache.routes.fetch */
const FETCH = "POST fetch";

/** @hime5 task-cache.routes.store */
const STORE = "POST store";

/** @hime5 task-cache.routes.blob */
const BLOB = "GET blob";

/** @hime5 task-cache.routes.no-type */
const NO_TYPE = "";

/** @hime5 task-cache.routes.unknown-caller */
const UNKNOWN_CALLER = "unknown";

const stored = Effect.fn("routes.stored")(function* stored(request: Request, route: Routed) {
  const admitted = yield* admitsWriter(request, route);
  if (!admitted) {
    return status(STATUS.unauthorized);
  }
  const body = yield* bodyOf(request);
  if (Option.isNone(body)) {
    return status(STATUS.tooLarge);
  }
  const affordable = yield* spendUpload;
  if (!affordable) {
    return status(STATUS.tooMany);
  }
  return yield* storeEntry({
    namespace: route.namespace,
    contentType: request.headers.get("content-type") ?? NO_TYPE,
    body: body.value,
  });
});

const fetched = Effect.fn("routes.fetched")(function* fetched(request: Request, route: Routed) {
  const open = yield* isPublic(route.namespace);
  if (!open) {
    return status(STATUS.notFound);
  }
  const body = yield* bodyOf(request);
  if (Option.isNone(body)) {
    return status(STATUS.tooLarge);
  }
  return yield* fetchEntries(route.namespace, body.value);
});

const blobRead = Effect.fn("routes.blobRead")(function* blobRead(_request: Request, route: Routed) {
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

export const routed = Effect.fn("routes.routed")(function* routed(request: Request) {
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
