import { HtmlHead } from "effect/ui/html";

import { site } from "#/config/index.ts";
import { metaProperty } from "#/seo.ts";
import type { PageHead } from "#/seo.ts";

/**
 * @hime5 portfolio.root-head.root-head
 * @stability experimental
 */
export const rootHead: PageHead = [
  metaProperty("og:locale", site.ogLocale),
  HtmlHead.meta({ name: "twitter:site", content: site.xHandle }),
  HtmlHead.link({ rel: "alternate", type: "application/rss+xml", href: site.feedPath }),
];
