import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages } from "@masseater.dev/plover";

import { ABOUT_TEXT, AboutPage } from "#/features/about/index.ts";
import { NotFoundPage } from "#/features/not-found/index.ts";
import { RankingPage } from "#/features/ranking/index.ts";
import { AppRoute, BASE_PATH } from "#/shared/config/index.ts";
import { TEXT } from "#/shared/ranking/index.ts";

/** @hime5 nimado.app.app @stability experimental */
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
