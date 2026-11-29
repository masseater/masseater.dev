import type { HtmlHead } from "@effect/ui/html";

import { site } from "#/shared/config/index.ts";
import { sitePageHead } from "#/shared/lib/index.ts";

/** @stability experimental */
export const songListHead: readonly HtmlHead.Entry[] = sitePageHead({
  title: site.name,
  description: site.description,
  path: "/",
  type: "website",
  extra: [],
});
