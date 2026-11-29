import { Router, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import type { HtmlHead } from "@effect/ui/html";
import { PortfolioHeader, SiteStage } from "@masseater.dev/effect-ui";
import { Schema } from "effect";

import { InspectPage } from "#/pages/inspect/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { WHY_COPY, WhyPage } from "#/pages/why/index.ts";
import { AppRoute, COPY } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";
import { rootHead, siteTitleHead, titleHead } from "#/shared/lib/head.ts";

const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } });

const pageHeadOf = (route: AppRouteType): readonly HtmlHead.Entry[] =>
  AppRoute.match(route, {
    Inspect: () => siteTitleHead,
    Why: () => titleHead(WHY_COPY.title),
    NotFound: () => titleHead(COPY.notFound),
    Unknown: () => titleHead(COPY.notFound),
  });

/** @stability experimental */
export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage,
}).make({
  init: (step) => ({ route: step.props.route }),
  update: { ChangedRoute: (step, { route }) => step.set({ route }).viewTransition() },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: ({ model }) => [...rootHead, ...pageHeadOf(model.route)],
  view: (html, { route }) =>
    SiteStage({
      html,
      children: [
        PortfolioHeader(html),
        AppRoute.match(route, {
          Inspect: () => html.keepAlive((kept) => InspectPage(kept, { key: "inspect" })),
          Why: () => WhyPage(html),
          NotFound: () => NotFoundPage(html),
          Unknown: () => NotFoundPage(html),
        }),
      ],
    }),
});
