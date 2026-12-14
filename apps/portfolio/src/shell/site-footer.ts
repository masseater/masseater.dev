import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { site } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { SocialLinkList } from "#/site-nav/index.ts";

const feedLabel = (): LocalizedText => verbatim("RSS");

/** @stability experimental */
export const SiteFooter = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "footer"> =>
  html.footer
    .class("font-display flex items-center justify-center gap-4 px-4 pb-8")
    .attr("data-slot", "page-footer")
    .children(
      SocialLinkList({ html, direction: "row" }),
      html.a
        .class("stage-link px-2 py-3 sm:hidden")
        .attr("href", site.feedPath)
        .children(feedLabel()),
    );

/** @stability experimental */
export const FeedLink = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "aside"> =>
  html.aside
    .class("vt-feed feed-slide-in fixed end-4 bottom-4 z-10 hidden sm:block")
    .attr("aria-label", messages.text("feedRegion"))
    .children(
      html.a.class("stage-link px-2 py-3").attr("href", site.feedPath).children(feedLabel()),
    );
