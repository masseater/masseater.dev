import { Router, UiSchema } from "@effect/ui";
import type { Component, View } from "@effect/ui";
import { Html } from "@effect/ui/html";
import type { HtmlHead } from "@effect/ui/html";
import { Schema } from "effect";

import { PortfolioHeader } from "#/shared/ui/portfolio-header.ts";
import { SiteStage } from "#/shared/ui/site-stage.ts";

/** @stability experimental */
export type RouteValue = Readonly<{ _tag: string }>;

/** @stability experimental */
export type RouteState<Route> = Readonly<{ route: Route }>;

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
  Router.Router,
  Html.Elements
>;

/** @stability experimental */
export type RoutedSiteOptions<Route extends RouteValue, Encoded> = Readonly<{
  routes: Router.Routes & Schema.Codec<Route, Encoded>;
  head: (route: Route) => readonly HtmlHead.Entry[];
  page: (html: RoutedSiteHtml<Route>, route: Route) => View.Content<RouteMessage<Route>>;
}>;

/** @stability experimental */
export const routedSite = <Route extends RouteValue, Encoded>({
  routes,
  head,
  page,
}: RoutedSiteOptions<Route, Encoded>): RoutedSite<Route> => {
  const message = UiSchema.TaggedEnum({ ChangedRoute: { route: routes } });
  return Html.component({
    name: "App",
    props: Schema.Struct({ route: routes }),
    model: Schema.Struct({ route: routes }),
    message,
  }).make({
    init: (step) => ({ route: step.props.route }),
    update: { ChangedRoute: (step, { route }) => step.set({ route }).viewTransition() },
    subscriptions: ({ model }) => [
      Router.subscription(routes, model.route, (route) => message.ChangedRoute({ route })),
    ],
    head: ({ model }) => head(model.route),
    view: (html, { route }) =>
      SiteStage({ html, children: [PortfolioHeader(html), page(html, route)] }),
  });
};
