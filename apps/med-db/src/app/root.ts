import { routed } from "@masseater.dev/plover";

import { AppRoute } from "#/shared/routes/index.ts";

import { pageOf } from "./shell/pages.ts";
import { SiteFooter, SiteHeader } from "./shell/site-header.ts";

const SKIP_TO_CONTENT = "本文へ移動";

/** @stability experimental */
export const App = routed(AppRoute, (html, route) =>
  html.div.children(
    html.a
      .class(
        "bg-primary text-primary-foreground sr-only z-20 rounded-full px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-4",
      )
      .attr("href", "#content")
      .children(SKIP_TO_CONTENT),
    SiteHeader(html, route),
    html.main
      .class("mx-auto max-w-6xl px-4 py-8 outline-hidden")
      .attrs({ id: "content", tabindex: "-1" })
      .children(pageOf(html, route)),
    SiteFooter(html),
  ),
);
