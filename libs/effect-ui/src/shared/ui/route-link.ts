import type { Html } from "@effect/ui/html";

import type { HtmlElement } from "#/shared/lib/element-types.ts";

/** @stability experimental */
export type RouteLinkOptions<Msg, Route> = Readonly<{
  html: Html.H<Msg>;
  routes: Readonly<{ print: (route: Route) => string }>;
  route: Route;
}>;

/** @stability experimental */
export const RouteLink = <Msg, Route>({
  html,
  routes,
  route,
}: RouteLinkOptions<Msg, Route>): HtmlElement<Msg, "a"> => html.a.attr("href", routes.print(route));
