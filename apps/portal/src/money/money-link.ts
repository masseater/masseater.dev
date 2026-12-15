import { Link } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import type { MoneySearchValue } from "#/routes/index.ts";
import { currentOf } from "#/ui/index.ts";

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
  Link(html, { href: AppRoute.print(AppRoute.Money({ search })), quiet: true }).attr(
    "aria-current",
    currentOf(current),
  );
