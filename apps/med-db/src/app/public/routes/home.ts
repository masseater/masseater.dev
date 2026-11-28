import { createRoute } from "@tanstack/react-router";

import { headOf, homeMeta, listMetas } from "#/entities/catalog/index.ts";
import { HomePage, loadHomePage } from "#/pages/home/index.ts";
import { SearchPage, loadSearchPage } from "#/pages/search/index.ts";

import { rootRoute, textSearch } from "./root.ts";

export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  loader: ({ context }) => loadHomePage(context.queryClient),
  head: () => headOf(homeMeta),
  component: HomePage,
});

export const searchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "search",
  validateSearch: textSearch,
  loader: ({ context }) => loadSearchPage(context.queryClient),
  head: () => headOf(listMetas.search),
  component: SearchPage,
});
