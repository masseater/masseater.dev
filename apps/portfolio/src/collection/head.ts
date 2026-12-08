import { sectionPath } from "#/config/index.ts";
import { categoryMeta } from "#/entry/index.ts";
import type { Category } from "#/entry/index.ts";
import { defaultImage, pageTitle, seo } from "#/seo.ts";
import type { PageHead } from "#/seo.ts";

/** @stability experimental */
export const collectionHead = (category: Category): PageHead =>
  seo({
    title: pageTitle(categoryMeta[category].title),
    description: categoryMeta[category].description,
    path: sectionPath(category),
    type: "website",
    image: defaultImage,
    extra: [],
    structuredData: [],
  });
