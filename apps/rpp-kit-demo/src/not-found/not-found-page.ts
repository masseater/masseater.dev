import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-5xl flex-col gap-6 px-4 py-12 sm:px-6")
    .children(
      html.h1.class("text-2xl font-bold").children(messages.text("notFound")),
      RouteLink({ html, routes: AppRoute, route: AppRoute.Demo() })
        .class("text-muted-foreground underline")
        .children(messages.text("back")),
    );
