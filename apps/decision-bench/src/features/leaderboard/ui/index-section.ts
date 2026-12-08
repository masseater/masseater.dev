import type { HtmlElement } from "@masseater.dev/effect-ui";
import { percent } from "bench-summary/schema";
import type { Html } from "effect/ui/html";

import { BarChart, colorOf, usd } from "#/shared/benchmark/index.ts";
import type { ModelResult } from "#/shared/benchmark/index.ts";
import { visibleModels } from "#/shared/filter-models/index.ts";
import { sortingOf } from "#/shared/page-shell/index.ts";
import type { PageControls } from "#/shared/page-shell/index.ts";
import { SortableTable } from "#/shared/sort-table/index.ts";
import type { TableColumn } from "#/shared/sort-table/index.ts";
import { Figure, Section } from "#/shared/ui/index.ts";

import { rowsOf } from "./index-rows.ts";

/** @hime5 decision-bench.index-section.chart-title */
const CHART_TITLE = "指数";

/** @hime5 decision-bench.index-section.caption */
const CAPTION = "指数と費用";

/** @hime5 decision-bench.index-section.label */
const LABEL = "モデル";

/** @hime5 decision-bench.index-section.table-id */
const TABLE_ID = "index";

/** @hime5 decision-bench.index-section.chart-id */
const CHART_ID = "index-chart";

/** @hime5 decision-bench.index-section.columns */
const COLUMNS: readonly TableColumn<ModelResult>[] = [
  {
    id: "index",
    header: "指数",
    sortValue: ({ index }) => index,
    display: ({ index }) => percent(index),
  },
  {
    id: "cost",
    header: "全タスクの費用",
    sortValue: ({ costUsd }) => costUsd,
    display: ({ costUsd }) => usd(costUsd),
  },
];

/** @stability experimental */
export const IndexSection = <Msg>({
  html,
  controls,
}: Readonly<{ html: Html.H<Msg>; controls: PageControls<Msg> }>): HtmlElement<Msg, "section"> => {
  const models = visibleModels(controls.filter);
  const chart = BarChart({
    html,
    title: CHART_TITLE,
    rows: rowsOf(models),
    hover: controls.hoverOf(CHART_ID),
  });
  return Section({
    html,
    id: "index",
    title: "総合指数（参考）",
    children: [
      Figure({ html, title: CHART_TITLE, children: [chart] }),
      SortableTable({
        html,
        ...sortingOf({ controls, id: TABLE_ID }),
        caption: CAPTION,
        label: LABEL,
        rows: models,
        keyOf: ({ model }) => model,
        labelOf: ({ label }) => label,
        colorOf: ({ model }) => colorOf(model),
        columns: COLUMNS,
      }),
    ],
  });
};
