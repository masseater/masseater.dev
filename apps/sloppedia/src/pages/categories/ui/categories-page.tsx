import { CategoriesView } from "@masseater.dev/sloppedia";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { wiki } from "#/shared/wiki/index.ts";

const route = getRouteApi("/_wiki/categories");

export const CategoriesPage = (): ReactNode => {
  const articles = route.useLoaderData();
  return <CategoriesView articles={articles} config={wiki} />;
};
