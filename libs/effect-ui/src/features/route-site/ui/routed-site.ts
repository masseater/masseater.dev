import { UiSchema } from "@effect/ui";
import type { Component, Router, View } from "@effect/ui";
import { Html } from "@effect/ui/html";
import type { HtmlHead } from "@effect/ui/html";
import { Schema } from "effect";

import { followRoute } from "./follow-route.ts";
import type { RouteState } from "./follow-route.ts";

/** @stability experimental */
export type RouteValue = Readonly<{ _tag: string }>;

/** @stability experimental */
export type RouteMessage<Route> = Readonly<{ _tag: "ChangedRoute"; route: Route }>;

/** @stability experimental */
export type RoutedSiteHtml<Route> = Html.H<RouteMessage<Route>> &
  Readonly<{
    keepAlive: <Kept>(
      content: (
        kept: Html.H<RouteMessage<Route>> & View.KeepAlive<RouteMessage<Route>, false>,
      ) => Kept,
    ) => Kept;
  }>;

/** @stability experimental */
export type RoutedSite<Route extends RouteValue> = Component.Component<
  "App",
  RouteState<Route>,
  RouteState<Route>,
  RouteMessage<Route>,
  never,
  Router.Services,
  Html.Elements
>;

/** @stability experimental */
export type RoutedSiteOptions<Route extends RouteValue, Encoded> = Readonly<{
  routes: Router.Routes & Schema.Codec<Route, Encoded>;
  head: (route: Route) => readonly HtmlHead.Entry[];
  page: (
    html: RoutedSiteHtml<Route>,
    route: Route,
  ) => View.Content<RouteMessage<Route>, Router.Services>;
  transitionTypes?: ((from: Route, to: Route) => readonly string[]) | undefined;
}>;

const NO_TYPES = (): readonly string[] => [];

/** @stability experimental */
export const routedSite = <Route extends RouteValue, Encoded>({
  routes,
  head,
  page,
  transitionTypes = NO_TYPES,
}: RoutedSiteOptions<Route, Encoded>): RoutedSite<Route> => {
  const message = UiSchema.TaggedEnum({ ChangedRoute: { route: routes } });
  const followed = followRoute(routes, (route) => message.ChangedRoute({ route }));
  return Html.component({
    name: "App",
    props: Schema.Struct({ route: routes }),
    model: Schema.Struct({ route: routes }),
    message,
  }).make({
    init: followed.init,
    update: {
      ChangedRoute: (step, changed) =>
        followed
          .changed(step, changed)
          .viewTransition(transitionTypes(step.model.route, changed.route)),
    },
    subscriptions: followed.subscriptions,
    head: ({ model }) => head(model.route),
    view: (html, { route }) => page(html, route),
  });
};
