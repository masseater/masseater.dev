import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages } from "@masseater.dev/plover";
import { Array as Arr, Effect } from "effect";

import { articleSlugs, preloadBody } from "#/article/index.ts";
import { BASE_PATH, site } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes.ts";
import { theme } from "#/theme.ts";
import {
  ArticlePage,
  CategoriesPage,
  MainPage,
  NotFoundView,
  articlePageHead,
  categoriesHead,
  mainHead,
  notFoundHead,
} from "#/wiki-page/index.ts";

import { WikiShell } from "./shell.ts";

/**
 * @hime5 sloppedia.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  shell: WikiShell,
  pages: {
    Main: page(MainPage, { head: mainHead, prefetch: false }),
    Categories: page(CategoriesPage, { head: categoriesHead, prefetch: false }),
    Article: page(ArticlePage, {
      props: ({ params }) => ({ slug: params.slug }),
      head: ({ params }) => articlePageHead(params.slug),
      prefetch: false,
    }),
  },
  notFound: { head: notFoundHead, view: (html) => NotFoundView({ html }) },
  i18n: messages,
  theme,
  ...pathSitePages({
    basePath: BASE_PATH,
    name: site.name,
    indexed: false,
    routes: ["/", "/:slug", "/categories"],
  }),
  preload: (route) =>
    AppRoute.match(route, {
      Article: ({ params }) => preloadBody(params.slug),
      Main: () => Effect.void,
      Categories: () => Effect.void,
      Unknown: () => Effect.void,
    }),
  prerender: [
    AppRoute.print(AppRoute.Main()),
    AppRoute.print(AppRoute.Categories()),
    ...Arr.map(articleSlugs(), (slug) => AppRoute.print(AppRoute.Article({ params: { slug } }))),
  ],
});
