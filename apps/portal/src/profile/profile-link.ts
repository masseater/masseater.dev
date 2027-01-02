import { Link, hrefOf } from "@r_masseater/plover/ui";
import { Option } from "effect";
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
}>): ReturnType<Html.H<Msg>["a"]["attr"]> =>
  Link(html, { href: hrefOf(AppRoute, AppRoute.Profile({ search })), quiet: true }).attr(
    "aria-current",
    Option.getOrUndefined(currentOf(current)),
  );
