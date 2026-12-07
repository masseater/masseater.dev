import { FailedPage } from "@masseater.dev/effect-ui";
import { pages, routed } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";

import { DemoPage } from "#/pages/demo/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { AppRoute, BASE_PATH, hero, notFound, siteName } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

const SITE = {
  name: siteName,
  lang: "ja",
  themeColor: "#ffffff",
  colorScheme: "light",
} as const;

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
  site: SITE,
  head: headOf,
  error: FailedPage,
  visibility: { origin: portfolio.url, image: `${BASE_PATH}/og.png`, indexed: false },
  published: true,
  csp: { script: ["'wasm-unsafe-eval'"], worker: ["blob:"] },
  prerender: [AppRoute.print(AppRoute.Demo())],
});
