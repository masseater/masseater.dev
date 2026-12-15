import { Link, Page, PageHeader } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @hime5 nimado.not-found-page.ranking-route */
const RANKING_ROUTE = AppRoute.Ranking({ search: {} });

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  Page(html.main, { width: "lg", gap: "lg", padding: "lg" }).children(
    PageHeader(html, { title: [messages.text("notFound")] }),
    Link(html, { href: AppRoute.print(RANKING_ROUTE), quiet: true }).children(
      messages.text("backToRanking"),
    ),
  );
