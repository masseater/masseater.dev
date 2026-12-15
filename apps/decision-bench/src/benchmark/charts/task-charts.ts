import { Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { Hover } from "#/benchmark/plot/index.ts";
import type { TaskEntry } from "#/benchmark/ranking.ts";
import { Figure } from "#/ui/index.ts";

import { BarChart } from "./bar-chart.ts";
import { ModelKey } from "./model-key.ts";
import { COST_AXIS, LATENCY_AXIS } from "./scatter-points.ts";
import { ScoreScatter } from "./score-scatter.ts";
import { skillRows, skillTitle } from "./skill-rows.ts";

/** @stability experimental */
export type ChartHovers<Msg> = Readonly<{
  skill: Hover<Msg>;
  latency: Hover<Msg>;
  cost: Hover<Msg>;
}>;

/** @stability experimental */
export const TaskCharts = <Msg>({
  html,
  entries,
  hovers,
}: Readonly<{
  html: Html.H<Msg>;
  entries: readonly TaskEntry[];
  hovers: ChartHovers<Msg>;
}>): HtmlElement<Msg, "div"> => {
  const title = skillTitle();
  const skill = BarChart({
    html,
    title,
    rows: skillRows(entries),
    hover: hovers.skill,
  });
  return Stack(html.div, { gap: "xl" }).children(
    Figure({ html, title, children: [skill] }),
    ScoreScatter({
      html,
      entries,
      axis: LATENCY_AXIS,
      measureOf: ({ result }) => result.p50Ms,
      hover: hovers.latency,
    }),
    ScoreScatter({
      html,
      entries,
      axis: COST_AXIS,
      measureOf: ({ result }) => result.costUsd,
      hover: hovers.cost,
    }),
    ModelKey({ html, entries }),
  );
};
