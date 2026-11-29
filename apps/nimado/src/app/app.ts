import type { HtmlHead } from "@effect/ui/html";
import { routedSite } from "@masseater.dev/effect-ui";

import { TEXT } from "#/entities/ranking/index.ts";
import { ABOUT_TEXT, AboutPage } from "#/pages/about/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { RankingPage } from "#/pages/ranking/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";
import { rootHead, siteTitleHead, titleHead } from "#/shared/lib/head.ts";

const pageHeadOf = (route: AppRouteType): readonly HtmlHead.Entry[] =>
  AppRoute.match(route, {
    Ranking: () => siteTitleHead,
    About: () => titleHead(ABOUT_TEXT.title),
    NotFound: () => titleHead(TEXT.notFound),
    Unknown: () => titleHead(TEXT.notFound),
  });

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: (route) => [...rootHead, ...pageHeadOf(route)],
  page: (html, route) =>
    AppRoute.match(route, {
      Ranking: (ranking) =>
        RankingPage(html, { key: AppRoute.printPath(ranking), props: { route: ranking } }),
      About: () => AboutPage(html),
      NotFound: () => NotFoundPage(html),
      Unknown: () => NotFoundPage(html),
    }),
});
