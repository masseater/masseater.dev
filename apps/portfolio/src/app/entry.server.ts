import { server } from "@masseater.dev/plover/worker";
import { env } from "cloudflare:workers";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";

import { site } from "#/shared/config/index.ts";
import { entries, feedXml } from "#/shared/entry/index.ts";
import { securityTxt } from "#/shared/lib/security-txt.ts";
import { servedStars } from "#/shared/star-songs/index.server.ts";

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

/** @hime5 portfolio.entry.server.worker @stability experimental */
export const worker = server({
  http: Layer.mergeAll(
    feed,
    security,
    servedStars(() => env),
  ),
});
