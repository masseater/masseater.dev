import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages } from "@masseater.dev/plover";

import { ABOUT_TEXT, AboutPage } from "#/about/index.ts";
import { AppRoute, BASE_PATH } from "#/config/index.ts";
import { NotFoundPage } from "#/not-found/index.ts";
import { RankingPage } from "#/ranking-page/index.ts";
import { TEXT } from "#/ranking/index.ts";

/**
 * @hime5 nimado.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  pages: {
    Ranking: page(RankingPage, {
      props: (route) => ({ route }),
      key: (route) => AppRoute.printPath(route),
      prefetch: false,
      head: () => ({ title: TEXT.title, description: TEXT.description }),
    }),
    About: page(AboutPage, {
      head: () => ({ title: ABOUT_TEXT.title, description: TEXT.description }),
    }),
  },
  notFound: {
    head: { title: TEXT.notFound, description: TEXT.description },
    view: NotFoundPage,
  },
  ...pathSitePages({ basePath: BASE_PATH, name: TEXT.title, indexed: false }),
  prerender: [AppRoute.print(AppRoute.Ranking({ search: {} })), AppRoute.print(AppRoute.About())],
});
