import { defaultImage, pageTitle, seo } from "#/shared/lib/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";
import { ROOT } from "#/shared/technique/index.ts";

import { INTRO, TITLE } from "./copy.ts";

/** @hime5 portfolio.head.seikin-index-summary @stability experimental */
export const seikinIndexSummary = { title: TITLE, description: INTRO } as const;

/** @hime5 portfolio.head.seikin-index-head @stability experimental */
export const seikinIndexHead: PageHead = seo({
  title: pageTitle(TITLE),
  description: INTRO,
  path: ROOT,
  type: "website",
  image: defaultImage,
  extra: [],
  structuredData: [],
});
