import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { site } from "#/shared/config/index.ts";
import { SocialLinkList } from "#/widgets/site-nav/index.ts";

const FEED_LABEL = "RSS";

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
        .children(FEED_LABEL),
    );

/** @stability experimental */
export const FeedLink = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> =>
  html.p
    .class("vt-feed feed-slide-in fixed right-4 bottom-4 z-10 hidden sm:block")
    .children(
      html.a.class("stage-link px-2 py-3").attr("href", site.feedPath).children(FEED_LABEL),
    );
