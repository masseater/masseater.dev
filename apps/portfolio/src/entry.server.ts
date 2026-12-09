import { server } from "@masseater.dev/plover/worker";
import { env } from "cloudflare:workers";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";

import { site } from "#/config/index.ts";
import { entries, feedXml } from "#/entry/index.ts";
import { securityTxt } from "#/security-txt.ts";
import { servedStars } from "#/star-songs/index.server.ts";

/** @hime5 portfolio.entry.server.feed */
const feed = HttpRouter.add(
  "GET",
  site.feedPath,
  HttpServerResponse.text(feedXml(entries), { contentType: "application/rss+xml; charset=utf-8" }),
);

/** @hime5 portfolio.entry.server.security */
const security = HttpRouter.add(
  "GET",
  site.securityTxtPath,
  securityTxt.pipe(Effect.map(HttpServerResponse.fromWeb)),
);

/**
 * @hime5 portfolio.entry.server.worker
 * @stability experimental
 */
export const worker = server({
  http: Layer.mergeAll(
    feed,
    security,
    servedStars(() => env),
  ),
});
