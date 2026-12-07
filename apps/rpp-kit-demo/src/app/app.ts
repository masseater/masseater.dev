import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { pages, routed } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";

import { DemoPage } from "#/pages/demo/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { AppRoute, BASE_PATH, hero, notFound, siteName } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

const headOf = (route: AppRouteType): PageHead => ({
  title: AppRoute.match(route, {
    Demo: () => siteName,
    NotFound: () => notFound.title,
    Unknown: () => notFound.title,
  }),
  description: hero.title,
});

const App = routed(AppRoute, (html, route) =>
  AppRoute.match(route, {
    Demo: () => DemoPage(html, { key: "demo", props: {} }),
    NotFound: () => NotFoundPage(html),
    Unknown: () => NotFoundPage(html),
  }),
);

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  ...pathSitePages({ basePath: BASE_PATH, name: siteName, indexed: false }),
  head: headOf,
  csp: { script: ["'wasm-unsafe-eval'"], worker: ["blob:"] },
  prerender: [AppRoute.print(AppRoute.Demo())],
});
