import type { View } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import type { AppServices, RoutesOf } from "#/shared/model/index.ts";

/** @stability experimental */
export type RoutedHtml = Html.H<never> &
  Readonly<{
    keepAlive: <Kept>(
      content: (kept: Html.H<never> & View.KeepAlive<never, false>) => Kept,
    ) => Kept;
  }>;

/** @stability experimental */
export const routed = <Route extends Readonly<{ _tag: string }>>(
  routes: RoutesOf<Route>,
  view: (html: RoutedHtml, route: Route) => View.Content<never, AppServices>,
) =>
  Html.component({
    name: "App",
    props: Schema.Struct({ route: routes }),
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: (step) => step.model,
    view: (html) => view(html, html.props.route),
  });
