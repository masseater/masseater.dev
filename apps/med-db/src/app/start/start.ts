import { run } from "@r_masseater/masseater-utils/workers-tracing/effect";
import {
  requestSpan,
  serverFnSpan,
} from "@r_masseater/masseater-utils/workers-tracing/tanstack-start";
import { createMiddleware, createStart } from "@tanstack/react-start";
import { Effect, Option } from "effect";
import { securedResult } from "security-headers/response";

import { withWebAnalytics } from "#/app/server/web-analytics.server.ts";
import { SEARCH_INDEX_ORIGIN } from "#/shared/config/index.ts";

const noindex = createMiddleware().server(({ next }) =>
  run(
    Effect.promise(() => Promise.resolve(next())).pipe(
      Effect.map(({ response }) => {
        const unindexed = new Response(response.body, response);
        unindexed.headers.set("X-Robots-Tag", "noindex");
        return unindexed;
      }),
    ),
  ),
);

const webAnalytics = createMiddleware().server(({ next }) =>
  run(
    Effect.promise(() => Promise.resolve(next())).pipe(
      Effect.map(({ response }) => withWebAnalytics(response)),
    ),
  ),
);

const securityHeaders = createMiddleware().server(({ next }) => securedResult(next));

export const startInstance = createStart(() => ({
  requestMiddleware: [
    requestSpan,
    securityHeaders,
    webAnalytics,
    ...Option.match(SEARCH_INDEX_ORIGIN, {
      onNone: () => [noindex],
      onSome: () => [],
    }),
  ],
  functionMiddleware: [serverFnSpan],
}));
