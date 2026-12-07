import { server } from "@masseater.dev/plover/worker";
import { env } from "cloudflare:workers";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";

import { entries, feedXml } from "#/entities/entry/index.ts";
import { servedStars } from "#/features/star-songs/index.server.ts";
import { site } from "#/shared/config/index.ts";
import { securityTxt } from "#/shared/lib/security-txt.ts";

const feed = HttpRouter.add(
  "GET",
  site.feedPath,
  HttpServerResponse.text(feedXml(entries), { contentType: "application/rss+xml; charset=utf-8" }),
);

const security = HttpRouter.add(
  "GET",
  site.securityTxtPath,
  securityTxt.pipe(Effect.map(HttpServerResponse.fromWeb)),
);

/** @stability experimental */
export const worker = server({
  http: Layer.mergeAll(
    feed,
    security,
    servedStars(() => env),
  ),
});
