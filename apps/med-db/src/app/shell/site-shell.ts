import { layout } from "@masseater.dev/plover";

import { AppRoute } from "#/shared/routes/index.ts";

import { SiteFooter, SiteHeader } from "./site-header.ts";

/** @hime5 med-db.site-shell.skip-to-content */
const SKIP_TO_CONTENT = "本文へ移動";

/** @hime5 med-db.site-shell.skip */
const SKIP =
  "bg-primary text-primary-foreground sr-only z-20 rounded-full px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-4";

/** @stability experimental */
export const SiteShell = layout(AppRoute, {
  name: "SiteShell",
  view: (html, page, route) =>
    html.div.children(
      html.a.class(SKIP).attr("href", "#content").children(SKIP_TO_CONTENT),
      SiteHeader(html, route),
      html.main
        .class("mx-auto max-w-6xl px-4 py-8 outline-hidden")
        .attrs({ id: "content", tabindex: "-1" })
        .children(page),
      SiteFooter(html),
    ),
});
