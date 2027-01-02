import { Link, hrefOf } from "@r_masseater/plover/ui";
import { Option } from "effect";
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
}>): ReturnType<Html.H<Msg>["a"]["attr"]> =>
  Link(html, { href: hrefOf(AppRoute, AppRoute.Money({ search })), quiet: true }).attr(
    "aria-current",
    Option.getOrUndefined(currentOf(current)),
  );
