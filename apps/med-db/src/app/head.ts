import { HtmlHead } from "@effect/ui/html";
import { routeHead, siteHead } from "@masseater.dev/effect-ui";
import { ownerScreenTitle } from "@masseater.dev/owner-auth/ui";

import { SITE_NAME } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

/** @stability experimental */
export const headOf = routeHead<AppRouteType>({
  root: siteHead({
    name: SITE_NAME,
    extra: [
      HtmlHead.meta({ name: "color-scheme", content: "dark" }),
      HtmlHead.link({ rel: "apple-touch-icon", href: "/apple-touch-icon.png" }),
    ],
  }),
  site: { name: SITE_NAME, titleSeparator: " | " },
  titleOf: ownerScreenTitle,
});
