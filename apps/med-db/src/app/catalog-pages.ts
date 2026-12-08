import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";

import { HomePage } from "#/features/home/index.ts";
import { SearchPage } from "#/features/search/index.ts";
import { TablesPage } from "#/features/tables/index.ts";
import { VideosPage } from "#/features/videos/index.ts";
import { listMetas } from "#/shared/catalog-views/index.ts";
import { SITE_DESCRIPTION, SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { titled } from "./page-head.ts";

/** @hime5 med-db.catalog-pages.catalog-pages @stability experimental */
export const catalogPages: Pick<
  PageMap<typeof AppRoute>,
  "Home" | "Search" | "Videos" | "Songs" | "People"
> = {
  Home: page(HomePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled(SITE_NAME, SITE_DESCRIPTION),
    prefetch: false,
  }),
  Search: page(SearchPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled("検索", listMetas.search.description),
    prefetch: false,
  }),
  Videos: page(VideosPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled("メドレー", listMetas.videos.description),
  }),
  Songs: page(TablesPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled("曲", listMetas.songs.description),
  }),
  People: page(TablesPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: titled("担当者", listMetas.people.description),
  }),
};
