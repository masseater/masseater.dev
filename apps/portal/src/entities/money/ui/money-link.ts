import type { Html } from "@effect/ui/html";
import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { AppRoute } from "#/shared/routes/index.ts";
import type { MoneySearchValue } from "#/shared/routes/index.ts";
import { currentOf } from "#/shared/ui/index.ts";

/** @stability experimental */
export const MoneyLink = <Msg>({
  html,
  search,
  current = false,
}: Readonly<{
  html: Html.H<Msg>;
  search: MoneySearchValue;
  current?: boolean;
}>): HtmlElement<Msg, "a"> =>
  RouteLink({ html, routes: AppRoute, route: AppRoute.Money({ search }) }).attr(
    "aria-current",
    currentOf(current),
  );
