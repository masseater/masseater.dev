import type { Html } from "@effect/ui/html";
import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { TEXT } from "#/entities/ranking/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

/** @stability experimental */
export const PageHeader = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "header"> =>
  html.header
    .class("flex items-baseline justify-between gap-4")
    .children(
      html.h1.class("text-2xl font-bold").children(TEXT.title),
      RouteLink({ html, routes: AppRoute, route: AppRoute.About() })
        .class("text-muted-foreground text-sm underline")
        .children(TEXT.about),
    );
