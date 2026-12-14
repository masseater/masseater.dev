import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { TEXT } from "#/ranking/index.ts";

/** @stability experimental */
export const PageHeader = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "header"> =>
  html.header
    .class("flex items-baseline justify-between gap-4")
    .children(
      html.h1.class("text-2xl font-bold").attr("translate", "no").children(TEXT.title),
      RouteLink({ html, routes: AppRoute, route: AppRoute.About() })
        .class("text-muted-foreground text-sm underline")
        .children(messages.text("about")),
    );
