import { layerHttp } from "@effect/ui/html/HtmlServerHttp";
import { siteDocument } from "@masseater.dev/effect-ui/site-server";
import { Array as Arr, Layer, pipe } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";

import { categories } from "#/entities/entry/index.server.ts";
import { entries, feedXml } from "#/entities/entry/index.ts";
import { techniqueList } from "#/entities/technique/index.ts";
import { AppRoute, site } from "#/shared/config/index.ts";

import { App, statusOf } from "./app.ts";

const feed = HttpRouter.add(
  "GET",
  site.feedPath,
  HttpServerResponse.text(feedXml(entries), { contentType: "application/rss+xml; charset=utf-8" }),
);

const SITEMAP_URL = new URL(site.sitemapFile, site.url).href;

const ROBOTS = Arr.join(["User-agent: *", "Allow: /", "", `Sitemap: ${SITEMAP_URL}`, ""], "\n");

const robots = HttpRouter.add("GET", site.robotsPath, HttpServerResponse.text(ROBOTS));

/** @internal */
const pages = Layer.mergeAll(
  layerHttp(App, {
    routes: AppRoute,
    base: import.meta.env.BASE_URL,
    document: siteDocument,
    status: statusOf,
  }),
  feed,
  robots,
);

export default pages;

export const prerender = [
  AppRoute.print(AppRoute.Home()),
  AppRoute.print(AppRoute.Projects({ search: {} })),
  AppRoute.print(AppRoute.SeikinIndex()),
  ...pipe(
    techniqueList,
    Arr.map(({ slug }) => AppRoute.print(AppRoute.SeikinTechnique({ params: { slug } }))),
  ),
  ...pipe(
    categories,
    Arr.map((category) =>
      AppRoute.print(AppRoute.Collection({ params: { category }, search: {} })),
    ),
  ),
  ...pipe(
    entries,
    Arr.map(({ category, slug }) => AppRoute.print(AppRoute.Entry({ params: { category, slug } }))),
  ),
  site.feedPath,
  site.robotsPath,
  AppRoute.print(AppRoute.NotFound()),
];
