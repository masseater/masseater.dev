import { ROOT } from "#/entities/technique/index.ts";
import { defaultImage, pageTitle, seo } from "#/shared/lib/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";

import { INTRO, TITLE } from "./copy.ts";

/** @stability experimental */
export const seikinIndexSummary = { title: TITLE, description: INTRO } as const;

/** @stability experimental */
export const seikinIndexHead: PageHead = seo({
  title: pageTitle(TITLE),
  description: INTRO,
  path: ROOT,
  type: "website",
  image: defaultImage,
  extra: [],
  structuredData: [],
});
