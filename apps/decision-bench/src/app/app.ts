import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { SiteStage, STAGE_SOURCES } from "@masseater.dev/effect-ui";
import { layout, page, pages } from "@masseater.dev/plover";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { NotFoundPage } from "#/features/not-found/index.ts";
import { tasks } from "#/shared/benchmark/index.ts";
import { AppRoute, BASE_PATH, SITE_TITLE } from "#/shared/config/index.ts";

import { AppMessage, AppModel, sortedBy, toggledSeries } from "./model.ts";
import { NOT_FOUND_HEAD, pageHeadOf, pageOf } from "./page.ts";

/** @hime5 decision-bench.app.unhovered */
const UNHOVERED = { focus: Option.none, hovered: Option.none } as const;

const BenchPage = Html.component({
  name: "BenchPage",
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
  view: (html, model) => pageOf(html, model, html.props.route),
});

/** @hime5 decision-bench.app.app @stability experimental */
export const app = pages(AppRoute, {
  shell: layout(AppRoute, {
    name: "SiteStage",
    view: (html, content) => SiteStage({ html, children: [content] }),
  }),
  pages: {
    Leaderboard: page(BenchPage, { props: (route) => ({ route }), head: pageHeadOf }),
    Task: page(BenchPage, { props: (route) => ({ route }), head: pageHeadOf }),
  },
  notFound: { head: NOT_FOUND_HEAD, view: NotFoundPage },
  ...pathSitePages({ basePath: BASE_PATH, name: SITE_TITLE, indexed: true }),
  csp: STAGE_SOURCES,
  prerender: [
    AppRoute.print(AppRoute.Leaderboard()),
    ...pipe(
      tasks,
      Arr.map(({ task }) => AppRoute.print(AppRoute.Task({ params: { task } }))),
    ),
  ],
});
