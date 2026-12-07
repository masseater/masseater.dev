import { Html } from "@effect/ui/html";
import { FailedPage, SiteStage, STAGE_SOURCES } from "@masseater.dev/effect-ui";
import { pages } from "@masseater.dev/plover";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";
import { Array as Arr, Option, Schema, pipe } from "effect";

import { tasks } from "#/entities/benchmark/index.ts";
import { AppRoute, BASE_PATH, SITE_TITLE } from "#/shared/config/index.ts";

import { AppMessage, AppModel, sortedBy, toggledSeries } from "./model.ts";
import { pageHeadOf, pageOf } from "./page.ts";

const UNHOVERED = { focus: Option.none, hovered: Option.none } as const;

const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: AppModel,
  message: AppMessage,
}).make({
  init: () => ({
    query: "",
    scope: "top",
    sorts: {},
    hidden: {},
    focus: Option.none(),
    hovered: Option.none(),
  }),
  update: {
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
  view: (html, model) => SiteStage({ html, children: [pageOf(html, model, html.props.route)] }),
});

const SITE = {
  name: SITE_TITLE,
  lang: "ja",
  themeColor: "#ffffff",
  colorScheme: "light",
} as const;

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  site: SITE,
  head: pageHeadOf,
  error: FailedPage,
  visibility: { origin: portfolio.url, image: `${BASE_PATH}/og.png`, indexed: true },
  published: true,
  csp: STAGE_SOURCES,
  prerender: [
    AppRoute.print(AppRoute.Leaderboard()),
    ...pipe(
      tasks,
      Arr.map(({ task }) => AppRoute.print(AppRoute.Task({ params: { task } }))),
    ),
  ],
});
