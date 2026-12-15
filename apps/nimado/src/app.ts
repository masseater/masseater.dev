import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages, verbatim } from "@masseater.dev/plover";

import { AboutPage } from "#/about/index.ts";
import { AppRoute, BASE_PATH } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { NotFoundPage } from "#/not-found/index.ts";
import { RankingPage } from "#/ranking-page/index.ts";
import { TEXT } from "#/ranking/index.ts";
import { theme } from "#/theme.ts";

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
      head: () => ({ title: verbatim(TEXT.title), description: messages.text("description") }),
    }),
    About: page(AboutPage, {
      head: () => ({
        title: messages.text("aboutTitle"),
        description: messages.text("description"),
      }),
    }),
  },
  notFound: {
    head: () => ({ title: messages.text("notFound"), description: messages.text("description") }),
    view: NotFoundPage,
  },
  i18n: messages,
  theme,
  ...pathSitePages({ basePath: BASE_PATH, name: TEXT.title, indexed: false }),
  prerender: [AppRoute.print(AppRoute.Ranking({ search: {} })), AppRoute.print(AppRoute.About())],
});
