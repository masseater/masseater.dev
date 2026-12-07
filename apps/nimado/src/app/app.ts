import { FailedPage } from "@masseater.dev/effect-ui";
import { pages, routed } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";

import { TEXT } from "#/entities/ranking/index.ts";
import { ABOUT_TEXT, AboutPage } from "#/pages/about/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { RankingPage } from "#/pages/ranking/index.ts";
import { AppRoute, BASE_PATH } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

const SITE = {
  name: TEXT.title,
  lang: "ja",
  themeColor: "#ffffff",
  colorScheme: "light",
} as const;

const headOf = (route: AppRouteType): PageHead => ({
  title: AppRoute.match(route, {
    Ranking: () => TEXT.title,
    About: () => ABOUT_TEXT.title,
    NotFound: () => TEXT.notFound,
    Unknown: () => TEXT.notFound,
  }),
  description: TEXT.description,
});

const App = routed(AppRoute, (html, route) =>
  AppRoute.match(route, {
    Ranking: (ranking) =>
      RankingPage(html, { key: AppRoute.printPath(ranking), props: { route: ranking } }),
    About: () => AboutPage(html),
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
  prerender: [AppRoute.print(AppRoute.Ranking({ search: {} })), AppRoute.print(AppRoute.About())],
});
