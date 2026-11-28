import { createFileRoute } from "@tanstack/react-router";

import { categoriesHead, CategoriesPage, loadCategories } from "#/pages/categories/index.ts";

export const Route = createFileRoute("/_wiki/categories")({
  loader: loadCategories,
  head: () => categoriesHead,
  component: CategoriesPage,
});
