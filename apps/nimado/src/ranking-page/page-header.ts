import { Link, PageHeader as Header, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { TEXT } from "#/ranking/index.ts";

/** @stability experimental */
export const PageHeader = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "header"> =>
  Header(html, {
    title: [Text(html.span).attr("translate", "no").children(TEXT.title)],
    children: [
      Text(Link(html, { href: AppRoute.print(AppRoute.About()), quiet: true }), {
        size: "sm",
      }).children(messages.text("about")),
    ],
  });
