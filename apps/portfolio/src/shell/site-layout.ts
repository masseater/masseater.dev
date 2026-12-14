import { Page, Stage } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Option } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { Section } from "#/config/index.ts";

import { FeedLink, SiteFooter } from "./site-footer.ts";
import { SiteHeader } from "./site-header.ts";

/** @stability experimental */
export const SiteLayout = <Msg>({
  html,
  page,
  current,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  page: string;
  current: Option.Option<Section>;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "div"> =>
  Stage(html, {
    children: [
      SiteHeader({ html, current }),
      Page(html.main.key(page), { width: "full", padding: "xl" }).children(children),
      SiteFooter(html),
      FeedLink(html),
    ],
  });
