import { HtmlHead } from "effect/ui/html";

import { site } from "#/shared/config/index.ts";
import { metaProperty } from "#/shared/lib/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";

/** @stability experimental */
export const rootHead: PageHead = [
  metaProperty("og:locale", site.ogLocale),
  HtmlHead.meta({ name: "twitter:site", content: site.xHandle }),
  HtmlHead.link({ rel: "alternate", type: "application/rss+xml", href: site.feedPath }),
];
