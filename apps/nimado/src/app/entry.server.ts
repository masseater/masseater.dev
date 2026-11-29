import { layerHttp } from "@effect/ui/html/HtmlServerHttp";
import { siteDocument } from "@masseater.dev/effect-ui/site-server";

import { AppRoute } from "#/shared/config/index.ts";

import { App } from "./app.ts";

/** @internal */
const pages = layerHttp(App, {
  routes: AppRoute,
  base: import.meta.env.BASE_URL,
  document: siteDocument,
});

export default pages;

export const prerender = [
  AppRoute.print(AppRoute.Ranking({ search: {} })),
  AppRoute.print(AppRoute.About()),
  AppRoute.print(AppRoute.NotFound()),
];
