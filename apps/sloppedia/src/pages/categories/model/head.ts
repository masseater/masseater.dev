import { pageHead } from "#/shared/lib/index.ts";
import type { Head } from "#/shared/lib/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

export const categoriesHead: Head = pageHead({
  title: wiki.labels.categories,
  description: "Sloppedia の記事をカテゴリごとに並べた一覧",
  path: "/categories",
  type: "website",
  extra: [],
});
