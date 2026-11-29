import { Effect, Record as Rec, pipe } from "effect";
import { Headers, HttpRouter, HttpServerResponse } from "effect/http";

import { SERVER_RESPONSE_HEADERS } from "#/entities/policy/index.ts";

const withSecurityHeaders = (
  response: HttpServerResponse.HttpServerResponse,
): HttpServerResponse.HttpServerResponse =>
  HttpServerResponse.setHeaders(
    response,
    pipe(
      SERVER_RESPONSE_HEADERS,
      Rec.filter((_value, name) => !Headers.has(response.headers, name)),
    ),
  );

/** @stability experimental */
export const securityHeaders = HttpRouter.middleware(
  (effect) => pipe(effect, Effect.map(withSecurityHeaders)),
  { global: true },
);
