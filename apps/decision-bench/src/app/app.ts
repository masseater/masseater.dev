import { Router } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { PortfolioHeader, SiteStage } from "@masseater.dev/effect-ui";
import { Option, Schema } from "effect";

import { AppRoute } from "#/shared/config/index.ts";
import { rootHead } from "#/shared/lib/head.ts";

import { AppMessage, AppModel, sortedBy, toggledSeries } from "./model.ts";
import { pageHeadOf, pageOf } from "./page.ts";

const UNHOVERED = { focus: Option.none, hovered: Option.none } as const;

/** @stability experimental */
export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: AppModel,
  message: AppMessage,
}).make({
  init: (step) => ({
    route: step.props.route,
    query: "",
    scope: "top",
    sorts: {},
    hidden: {},
    focus: Option.none(),
    hovered: Option.none(),
  }),
  update: {
    ChangedRoute: (step, { route }) => step.evolve({ route: () => route, ...UNHOVERED }),
    ChangedQuery: (step, { query }) => step.evolve({ query: () => query }),
    ChangedScope: (step, { scope }) => step.evolve({ scope: () => scope }),
    SortedBy: (step, { table, column }) =>
      step.evolve({ sorts: (sorts) => sortedBy({ sorts, table, column }) }),
    ToggledSeries: (step, { task, model }) =>
      step.evolve({ hidden: (hidden) => toggledSeries({ hidden, task, model }) }),
    FocusedSeries: (step, { model }) => step.evolve({ focus: () => Option.some(model) }),
    HoveredMark: (step, { chart, key }) =>
      step.evolve({ hovered: () => Option.some({ chart, key }) }),
    HoveredPoint: (step, { chart, key, model }) =>
      step.evolve({ focus: () => Option.some(model), hovered: () => Option.some({ chart, key }) }),
    LeftMark: (step) => step.evolve(UNHOVERED),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: ({ model }) => [...rootHead, ...pageHeadOf(model.route)],
  view: (html, model) =>
    SiteStage({ html, children: [PortfolioHeader(html), pageOf(html, model)] }),
});
