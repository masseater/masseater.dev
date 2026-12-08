import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/routes/index.ts";
import { currentOf } from "#/shared/ui/index.ts";
import type { ProfileSearchValue } from "#/shared/watashi/index.ts";

/** @stability experimental */
export const ProfileLink = <Msg>({
  html,
  search,
  current,
  style,
}: Readonly<{
  html: Html.H<Msg>;
  search: ProfileSearchValue;
  current: boolean;
  style: string;
}>): HtmlElement<Msg, "a"> =>
  RouteLink({ html, routes: AppRoute, route: AppRoute.Profile({ search }) })
    .class(style)
    .attr("aria-current", currentOf(current));
