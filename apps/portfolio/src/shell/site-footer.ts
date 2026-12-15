import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, Link, Morph, Overlay, Text, Visible } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { site } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { SocialLinkList } from "#/site-nav/index.ts";

const feedLabel = (): LocalizedText => verbatim("RSS");

/** @stability experimental */
export const SiteFooter = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "footer"> => {
  const feed = Text(Link(html, { href: site.feedPath, quiet: true }), { size: "sm", caps: true });
  return Cluster(html.footer, { justify: "center", gap: "lg", padding: "lg" }).children(
    SocialLinkList(html),
    Visible(feed, { until: "sm" }).children(feedLabel()),
  );
};

/** @stability experimental */
export const FeedLink = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "aside"> => {
  const feed = Text(Link(html, { href: site.feedPath, quiet: true }), { size: "sm", caps: true });
  return Visible(Overlay(html.aside, { at: "bottom-end", fixed: true }), { from: "sm" })
    .attr("aria-label", messages.text("feedRegion"))
    .children(Morph(feed, "feed-link").children(feedLabel()));
};
