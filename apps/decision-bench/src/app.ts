import { PathSiteStage, pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { layout, page, pages } from "@masseater.dev/plover";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { tasks } from "#/benchmark/index.ts";
import { AppRoute, BASE_PATH, SITE_TITLE, messages } from "#/config/index.ts";
import { NotFoundPage } from "#/not-found/index.ts";
import { theme } from "#/theme.ts";

import { AppMessage, AppModel, initialState, sortedBy, toggledSeries } from "./model.ts";
import { notFoundHead, pageHeadOf, pageOf } from "./page.ts";

/** @hime5 decision-bench.app.unhovered */
const UNHOVERED = { focus: Option.none, hovered: Option.none } as const;

const BenchPage = Html.component({
  name: "BenchPage",
  props: Schema.Struct({ route: AppRoute }),
  model: AppModel,
  message: AppMessage,
}).make({
  init: initialState,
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
  view: (html, model) => pageOf(html, model, html.props.route),
});

/**
 * @hime5 decision-bench.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  shell: layout(AppRoute, {
    name: "PathSiteStage",
    view: (html, content) => PathSiteStage(html, [content]),
  }),
  pages: {
    Leaderboard: page(BenchPage, { props: (route) => ({ route }), head: pageHeadOf }),
    Task: page(BenchPage, { props: (route) => ({ route }), head: pageHeadOf }),
  },
  notFound: { head: notFoundHead, view: NotFoundPage },
  ...pathSitePages({
    basePath: BASE_PATH,
    name: SITE_TITLE,
    indexed: true,
    routes: ["/", "/tasks/:task"],
  }),
  theme,
  i18n: messages,
  prerender: [
    AppRoute.print(AppRoute.Leaderboard()),
    ...pipe(
      tasks,
      Arr.map(({ task }) => AppRoute.print(AppRoute.Task({ params: { task } }))),
    ),
  ],
});
