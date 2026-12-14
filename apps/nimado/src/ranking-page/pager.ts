import { Cluster, Link, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { pageLabel } from "#/ranking/index.ts";
import type { RankingSearch } from "#/ranking/index.ts";

/** @hime5 nimado.pager.step */
const STEP = 1;

/** @hime5 nimado.pager.first-page */
const FIRST_PAGE = 1;

const pagerLink = <Msg>({
  html,
  search,
  page,
  enabled,
  text,
}: Readonly<{
  html: Html.H<Msg>;
  search: RankingSearch;
  page: number;
  enabled: boolean;
  text: string;
}>): HtmlElement<Msg, "a"> | HtmlElement<Msg, "span"> => {
  if (!enabled) {
    return Text(html.span, { quiet: true }).children(text);
  }
  const route = AppRoute.Ranking({ search: { ...search, page } });
  return Link(html, { href: AppRoute.print(route) }).children(text);
};

/** @stability experimental */
export const Pager = <Msg>({
  html,
  search,
  page,
  pages,
}: Readonly<{
  html: Html.H<Msg>;
  search: RankingSearch;
  page: number;
  pages: number;
}>): HtmlElement<Msg, "nav"> =>
  Text(Cluster(html.nav, { gap: "lg", justify: "center" }), { size: "sm", numeric: true }).children(
    pagerLink({
      html,
      search,
      page: page - STEP,
      enabled: page > FIRST_PAGE,
      text: messages.text("previous"),
    }),
    Text(html.span).children(pageLabel({ page, pages })),
    pagerLink({
      html,
      search,
      page: page + STEP,
      enabled: page < pages,
      text: messages.text("next"),
    }),
  );
