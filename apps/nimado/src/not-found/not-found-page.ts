import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @hime5 nimado.not-found-page.ranking-route */
const RANKING_ROUTE = AppRoute.Ranking({ search: {} });

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8")
    .children(
      html.h1.class("text-2xl font-bold").children(messages.text("notFound")),
      RouteLink({ html, routes: AppRoute, route: RANKING_ROUTE })
        .class("text-muted-foreground underline")
        .children(messages.text("backToRanking")),
    );
