import { HtmlHead } from "@effect/ui/html";
import { routeHead, siteHead } from "@masseater.dev/effect-ui";

import { SITE_NAME } from "#/shared/config/index.ts";

import { titleOf } from "./shell/crumbs.ts";

/** @stability experimental */
export const headOf = routeHead({
  root: siteHead({
    name: SITE_NAME,
    extra: [HtmlHead.meta({ name: "robots", content: "noindex" })],
  }),
  site: { name: SITE_NAME, titleSeparator: " | " },
  titleOf,
});
