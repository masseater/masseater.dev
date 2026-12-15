import { TopBar } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Option } from "effect";
import type { Html } from "effect/ui/html";

import type { Section } from "#/config/index.ts";
import { SectionLinkList, SiteLogo } from "#/site-nav/index.ts";

/** @stability experimental */
export const SiteHeader = <Msg>({
  html,
  current,
}: Readonly<{ html: Html.H<Msg>; current: Option.Option<Section> }>): HtmlElement<Msg, "header"> =>
  TopBar(html.header).children(SiteLogo(html), SectionLinkList({ html, current }));
