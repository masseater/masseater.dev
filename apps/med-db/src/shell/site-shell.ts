import { layout } from "@masseater.dev/plover";
import { ButtonLink, Page, Stack, VisuallyHidden } from "@masseater.dev/plover/ui";

import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";

import { SiteFooter, SiteHeader } from "./site-header.ts";

/** @stability experimental */
export const SiteShell = layout(AppRoute, {
  name: "SiteShell",
  view: (html, page, route) =>
    Stack(html.div, { gap: "none" }).children(
      VisuallyHidden(ButtonLink(html, { href: "#content" })).children(
        messages.text("skipToContent"),
      ),
      SiteHeader(html, route),
      Page(html.main, { width: "xl", padding: "lg" })
        .attrs({ id: "content", tabindex: "-1" })
        .children(page),
      SiteFooter(html),
    ),
});
