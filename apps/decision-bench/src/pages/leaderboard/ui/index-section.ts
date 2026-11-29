import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { percent } from "bench-summary/format";

import { BarChart, colorOf, usd } from "#/entities/benchmark/index.ts";
import type { ModelResult } from "#/entities/benchmark/index.ts";
import { visibleModels } from "#/features/filter-models/index.ts";
import { SortableTable } from "#/features/sort-table/index.ts";
import type { TableColumn } from "#/features/sort-table/index.ts";
import { Figure, Section } from "#/shared/ui/index.ts";
import { sortingOf } from "#/widgets/page-shell/index.ts";
import type { PageControls } from "#/widgets/page-shell/index.ts";

import { rowsOf } from "./index-rows.ts";

const CHART_TITLE = "指数";
const CAPTION = "指数と費用";
const LABEL = "モデル";
const TABLE_ID = "index";
const CHART_ID = "index-chart";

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
