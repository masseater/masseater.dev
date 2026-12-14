import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute, messages } from "#/config/index.ts";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8 sm:px-8")
    .children(
      html.h1.class("text-2xl font-bold").children(messages.text("notFound")),
      RouteLink({ html, routes: AppRoute, route: AppRoute.Leaderboard() })
        .class("text-primary text-sm underline")
        .children(messages.text("backToOverview")),
    );
