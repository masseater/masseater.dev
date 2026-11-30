import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Option } from "effect";

import type { Section } from "#/shared/config/index.ts";
import { SectionLinkList, SiteLogo } from "#/widgets/site-nav/index.ts";

/** @stability experimental */
export const SiteHeader = <Msg>({
  html,
  current,
}: Readonly<{ html: Html.H<Msg>; current: Option.Option<Section> }>): HtmlElement<Msg, "header"> =>
  html.header
    .class(
      "site-header bg-background/90 sticky top-0 z-20 flex flex-wrap content-center items-center px-4 backdrop-blur-xl sm:grid sm:grid-cols-3 sm:gap-2 sm:px-6",
    )
    .attr("data-site-header", "")
    .children(SiteLogo(html), SectionLinkList({ html, direction: "header", current }));
