import { categoryMeta } from "#/entities/entry/index.ts";
import type { Category } from "#/entities/entry/index.ts";
import { sectionPath } from "#/shared/config/index.ts";
import { defaultImage, pageTitle, seo } from "#/shared/lib/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";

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
