import type { Html } from "@effect/ui/html";
import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { AppRoute, notFound } from "#/shared/config/index.ts";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-5xl flex-col gap-6 px-4 py-12 sm:px-6")
    .children(
      html.h1.class("text-2xl font-bold").children(notFound.title),
      RouteLink({ html, routes: AppRoute, route: AppRoute.Demo() })
        .class("text-muted-foreground underline")
        .children(notFound.back),
    );
