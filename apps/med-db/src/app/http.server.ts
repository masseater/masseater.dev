import { ownerAuthEndpoints } from "@masseater.dev/owner-auth/server";
import { webRoutes } from "@masseater.dev/plover/worker";
import { Boolean as Bool, Effect, Layer, Option, String as Str, pipe } from "effect";
import { Headers, HttpRouter, HttpServerResponse } from "effect/http";
import type { HttpBody } from "effect/http";
import { securityHeaders } from "security-headers/http";

import { SEARCH_INDEX_ORIGIN } from "#/shared/config/index.ts";

import { serveMcp } from "./mcp/index.server.ts";
import { handleAuth } from "./server/auth.server.ts";
import { injectBeacon } from "./server/web-analytics.server.ts";

const ROBOTS = "X-Robots-Tag";

const NOINDEX = "noindex";

const contentTypeOf = (body: HttpBody.HttpBody.Proto): Option.Option<string> =>
  Option.fromNullishOr(body.contentType);

const isHtml = (response: HttpServerResponse.HttpServerResponse): boolean =>
  pipe(
    contentTypeOf(response.body),
    Option.orElse(() => Headers.get(response.headers, "content-type")),
    Option.exists(Str.startsWith("text/html")),
  );

const withBeacon = (
  response: HttpServerResponse.HttpServerResponse,
): HttpServerResponse.HttpServerResponse =>
  Bool.match(isHtml(response), {
    onFalse: () => response,
    onTrue: () => response.pipe(HttpServerResponse.toWeb, injectBeacon, HttpServerResponse.fromWeb),
  });

const indexed = (
  response: HttpServerResponse.HttpServerResponse,
): HttpServerResponse.HttpServerResponse =>
  Option.match(SEARCH_INDEX_ORIGIN, {
    onNone: () => HttpServerResponse.setHeader(response, ROBOTS, NOINDEX),
    onSome: () => response,
  });

const pageHeaders = HttpRouter.middleware(
  (effect) => pipe(effect, Effect.map(withBeacon), Effect.map(indexed)),
  { global: true },
);

/** @stability experimental */
export const medDbHttp = Layer.mergeAll(
  webRoutes(ownerAuthEndpoints({ mcp: serveMcp, auth: handleAuth })),
  securityHeaders,
  pageHeaders,
);
