import type { PageHead as PloverHead } from "@masseater.dev/plover";

import { messages } from "#/messages.ts";
import { defaultImage, pageTitle, seo } from "#/seo.ts";
import type { PageHead } from "#/seo.ts";
import { ROOT } from "#/technique/index.ts";

/** @stability experimental */
export const seikinIndexSummary = (): PloverHead => ({
  title: messages.text("collectionTitle"),
  description: messages.text("seikinIntro"),
});

/**
 * @hime5 portfolio.head.seikin-index-head
 * @stability experimental
 */
export const seikinIndexHead: PageHead = seo({
  title: pageTitle(messages.text("collectionTitle")),
  description: messages.text("seikinIntro"),
  path: ROOT,
  type: "website",
  image: defaultImage,
  extra: [],
  structuredData: [],
});
