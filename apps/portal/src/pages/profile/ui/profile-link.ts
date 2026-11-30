import type { Html } from "@effect/ui/html";
import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import type { ProfileSearchValue } from "#/entities/watashi/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { currentOf } from "#/shared/ui/index.ts";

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
