import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/config/index.ts";

/** @hime5 decision-bench.not-found-page.not-found-title */
export const NOT_FOUND_TITLE = "ページが見つからない";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8 sm:px-8")
    .children(
      html.h1.class("text-2xl font-bold").children(NOT_FOUND_TITLE),
      RouteLink({ html, routes: AppRoute, route: AppRoute.Leaderboard() })
        .class("text-primary text-sm underline")
        .children("概要に戻る"),
    );
