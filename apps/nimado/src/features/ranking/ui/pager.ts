import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/config/index.ts";
import { TEXT, pageLabel } from "#/shared/ranking/index.ts";
import type { RankingSearch } from "#/shared/ranking/index.ts";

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
    return html.span.class("text-muted-foreground").children(text);
  }
  const route = AppRoute.Ranking({ search: { ...search, page } });
  return RouteLink({ html, routes: AppRoute, route }).class("underline").children(text);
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
  html.nav.class("flex items-center justify-center gap-4 text-sm tabular-nums").children(
    pagerLink({
      html,
      search,
      page: page - STEP,
      enabled: page > FIRST_PAGE,
      text: TEXT.previous,
    }),
    html.span.children(pageLabel({ page, pages })),
    pagerLink({ html, search, page: page + STEP, enabled: page < pages, text: TEXT.next }),
  );
