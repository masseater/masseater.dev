import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

/** @stability experimental */
export const PageLink = <Msg>({
  html,
  route,
}: Readonly<{ html: Html.H<Msg>; route: AppRouteType }>): HtmlElement<Msg, "a"> =>
  html.a.attr("href", AppRoute.print(route));
