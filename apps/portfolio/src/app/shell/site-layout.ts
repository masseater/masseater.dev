import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { Stage } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Option } from "effect";

import type { Section } from "#/shared/config/index.ts";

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
  Stage({
    html,
    children: [
      SiteHeader({ html, current }),
      html.main
        .key(page)
        .class("vt-match mx-auto w-full max-w-5xl flex-1 px-4 py-12 has-data-wide:max-w-400")
        .children(children),
      SiteFooter(html),
      FeedLink(html),
    ],
  });
