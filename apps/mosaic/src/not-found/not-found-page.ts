import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-xl flex-col gap-6 p-8")
    .children(
      html.h1.class("text-2xl font-bold").children(messages.text("notFound")),
      RouteLink({ html, routes: AppRoute, route: AppRoute.Gallery() })
        .class("text-muted-foreground underline")
        .children(messages.text("backToList")),
    );
