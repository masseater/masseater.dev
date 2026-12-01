import type { Router, View } from "@effect/ui";
import type { Html } from "@effect/ui/html";

import type { Remote } from "#/shared/model/index.ts";

/**
 * What a page of a plover app may need: the queries it reads and the router.
 *
 * @stability experimental
 */
export type PageNeeds = Remote | Router.Services;

/**
 * What a page of a plover app renders, for an app whose root sends `Msg`.
 *
 * @stability experimental
 */
export type PageView<Msg> = View.Content<Msg, PageNeeds>;

/**
 * The page of each route tag in `Key`, given the route it shows.
 *
 * @stability experimental
 */
export type Pages<Route extends Readonly<{ _tag: string }>, Msg, Key extends Route["_tag"]> = {
  readonly [Name in Key]: (route: Extract<Route, Readonly<{ _tag: Name }>>) => PageView<Msg>;
};

/**
 * What a page component takes: a key from the route's path and the route.
 *
 * @stability experimental
 */
export type PageOptions<Route> = Readonly<{ key: string; props: Readonly<{ route: Route }> }>;

/**
 * Mounts page components keyed by the route's path, so a new path starts a fresh page and a change
 * to the search alone updates the page in place.
 *
 * @stability experimental
 */
export const mountPage =
  <Route>(routes: Readonly<{ printPath: (route: Route) => string }>) =>
  <Msg, Shown extends Route>(
    html: Html.H<Msg>,
    page: (html: Html.H<Msg>, options: PageOptions<Shown>) => PageView<Msg>,
  ) =>
  (route: Shown): PageView<Msg> =>
    page(html, { key: routes.printPath(route), props: { route } });
