import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { BarChart, colorOf, percent, usd } from "#/benchmark/index.ts";
import type { ModelResult } from "#/benchmark/index.ts";
import { messages } from "#/config/index.ts";
import { visibleModels } from "#/filter-models/index.ts";
import { sortingOf } from "#/page-shell/index.ts";
import type { PageControls } from "#/page-shell/index.ts";
import { SortableTable } from "#/sort-table/index.ts";
import type { TableColumn } from "#/sort-table/index.ts";
import { Figure, Section } from "#/ui/index.ts";

import { rowsOf } from "./index-rows.ts";

/** @hime5 decision-bench.index-section.table-id */
const TABLE_ID = "index";

/** @hime5 decision-bench.index-section.chart-id */
const CHART_ID = "index-chart";

const columns = (): readonly TableColumn<ModelResult>[] => [
  {
    id: "index",
    header: messages.text("index"),
    sortValue: ({ index }) => index,
    display: ({ index }) => percent(index),
  },
  {
    id: "cost",
    header: messages.text("totalCost"),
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
    title: messages.text("index"),
    rows: rowsOf(models),
    hover: controls.hoverOf(CHART_ID),
  });
  return Section({
    html,
    id: "index",
    title: messages.text("indexTitle"),
    children: [
      Figure({ html, title: messages.text("index"), children: [chart] }),
      SortableTable({
        html,
        ...sortingOf({ controls, id: TABLE_ID }),
        caption: messages.text("indexCaption"),
        label: messages.text("model"),
        rows: models,
        keyOf: ({ model }) => model,
        labelOf: ({ label }) => verbatim(label),
        colorOf: ({ model }) => colorOf(model),
        columns: columns(),
      }),
    ],
  });
};
