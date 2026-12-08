import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import type { TaskEntry } from "#/shared/benchmark/model/ranking.ts";
import type { Hover } from "#/shared/benchmark/ui/plot/index.ts";
import { Figure } from "#/shared/ui/index.ts";

import { BarChart } from "./bar-chart.ts";
import { ModelKey } from "./model-key.ts";
import { COST_AXIS, LATENCY_AXIS } from "./scatter-points.ts";
import { ScoreScatter } from "./score-scatter.ts";
import { skillRows } from "./skill-rows.ts";

/** @hime5 decision-bench.task-charts.skill-title */
const SKILL_TITLE = "skill";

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
  const skill = BarChart({
    html,
    title: SKILL_TITLE,
    rows: skillRows(entries),
    hover: hovers.skill,
  });
  return html.div.class("flex flex-col gap-10").children(
    Figure({ html, title: SKILL_TITLE, children: [skill] }),
    ScoreScatter({
      html,
      entries,
      title: "skill × p50 レイテンシ",
      axis: LATENCY_AXIS,
      measureOf: ({ result }) => result.p50Ms,
      hover: hovers.latency,
    }),
    ScoreScatter({
      html,
      entries,
      title: "skill × タスク全体の費用",
      axis: COST_AXIS,
      measureOf: ({ result }) => result.costUsd,
      hover: hovers.cost,
    }),
    ModelKey({ html, entries }),
  );
};
