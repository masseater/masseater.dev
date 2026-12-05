import { isHtml } from "@r_masseater/masseater-utils/security-headers/http";
import { Boolean as Bool, Effect } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";

import { injectBeacon } from "./server/web-analytics.server.ts";

const withBeacon = (
  response: HttpServerResponse.HttpServerResponse,
): HttpServerResponse.HttpServerResponse =>
  Bool.match(isHtml(response), {
    onFalse: () => response,
    onTrue: () => response.pipe(HttpServerResponse.toWeb, injectBeacon, HttpServerResponse.fromWeb),
  });

/** @stability experimental */
export const medDbHttp = HttpRouter.middleware((effect) => effect.pipe(Effect.map(withBeacon)), {
  global: true,
});
