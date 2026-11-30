import { HtmlHead } from "@effect/ui/html";
import { siteHead } from "@masseater.dev/effect-ui";

import { site } from "#/shared/config/index.ts";
import { metaProperty } from "#/shared/lib/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";

/** @stability experimental */
export const rootHead: PageHead = siteHead({
  name: site.name,
  extra: [
    HtmlHead.meta({ name: "color-scheme", content: "light" }),
    metaProperty("og:locale", site.ogLocale),
    HtmlHead.meta({ name: "twitter:card", content: "summary_large_image" }),
    HtmlHead.meta({ name: "twitter:site", content: site.xHandle }),
    HtmlHead.link({ rel: "apple-touch-icon", href: "/apple-touch-icon.png" }),
    HtmlHead.link({ rel: "alternate", type: "application/rss+xml", href: site.feedPath }),
  ],
});
