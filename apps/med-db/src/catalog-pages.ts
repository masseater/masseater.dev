import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";

import { HomePage } from "#/home/index.ts";
import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";
import { SearchPage } from "#/search/index.ts";
import { TablesPage } from "#/tables/index.ts";
import { VideosPage } from "#/videos/index.ts";

import { siteDescription, siteName, titled } from "./page-head.ts";

/**
 * @hime5 med-db.catalog-pages.catalog-pages
 * @stability experimental
 */
export const catalogPages: Pick<
  PageMap<typeof AppRoute>,
  "Home" | "Search" | "Videos" | "Songs" | "People"
> = {
  Home: page(HomePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled(siteName, siteDescription),
    prefetch: false,
  }),
  Search: page(SearchPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled(() => messages.text("search"), siteDescription),
    prefetch: false,
  }),
  Videos: page(VideosPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled(
      () => messages.text("videosTitle"),
      () => messages.text("videosDescription"),
    ),
  }),
  Songs: page(TablesPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled(
      () => messages.text("songsTitle"),
      () => messages.text("songsDescription"),
    ),
  }),
  People: page(TablesPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled(
      () => messages.text("peopleTitle"),
      () => messages.text("peopleDescription"),
    ),
  }),
};
