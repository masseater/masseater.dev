import { Link } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import { currentOf } from "#/ui/index.ts";
import type { ProfileSearchValue } from "#/watashi/index.ts";

/** @stability experimental */
export const ProfileLink = <Msg>({
  html,
  search,
  current,
}: Readonly<{
  html: Html.H<Msg>;
  search: ProfileSearchValue;
  current: boolean;
}>): HtmlElement<Msg, "a"> =>
  Link(html, { href: AppRoute.print(AppRoute.Profile({ search })), quiet: true }).attr(
    "aria-current",
    currentOf(current),
  );
