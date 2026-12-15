import { layout } from "@masseater.dev/plover";
import { Stack, Main } from "@masseater.dev/plover/ui";

import { AppRoute } from "#/routes/index.ts";

import { SiteFooter, SiteHeader } from "./site-header.ts";

/** @stability experimental */
export const SiteShell = layout(AppRoute, {
  name: "SiteShell",
  view: (html, page, route) =>
    Stack(html.div, { gap: "none" }).children(
      SiteHeader(html, route),
      Main(html, { width: "xl", padding: "lg" }).children(page),
      SiteFooter(html),
    ),
});
