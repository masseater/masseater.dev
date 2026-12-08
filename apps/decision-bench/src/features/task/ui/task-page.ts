import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Option } from "effect";
import { Array as Arr } from "effect";
import type { Html } from "effect/ui/html";
import { MousePointerClick, TrendingDown } from "lucide";

import { ReliabilityChart, TaskCharts, notesOf, tasks } from "#/shared/benchmark/index.ts";
import type { TaskInfo } from "#/shared/benchmark/index.ts";
import { visibleEntries } from "#/shared/filter-models/index.ts";
import { PageShell } from "#/shared/page-shell/index.ts";
import type { PageControls } from "#/shared/page-shell/index.ts";
import { MethodLink, NoteList, Section } from "#/shared/ui/index.ts";
import type { Note } from "#/shared/ui/index.ts";

import { TaskTables } from "./task-tables.ts";

/** @hime5 decision-bench.task-page.reliability-title */
const RELIABILITY_TITLE = "確信度と実際の正解率";

/** @hime5 decision-bench.task-page.reliability-notes */
const RELIABILITY_NOTES: readonly Note[] = [
  { icon: TrendingDown, text: "対角線より下は過信" },
  { icon: MousePointerClick, text: "凡例をクリックで表示を切り替え、ホバーでそのモデルを強調" },
];

export const taskOf = (task: string): Option.Option<TaskInfo> =>
  Arr.findFirst(tasks, (candidate) => candidate.task === task);

/** @stability experimental */
export const TaskPage = <Msg>({
  html,
  info,
  controls,
}: Readonly<{
  html: Html.H<Msg>;
  info: TaskInfo;
  controls: PageControls<Msg>;
}>): HtmlElement<Msg, "main"> => {
  const entries = visibleEntries({ task: info.task, view: controls.filter });
  const hovers = {
    skill: controls.hoverOf(`${info.task}-skill`),
    latency: controls.hoverOf(`${info.task}-latency`),
    cost: controls.hoverOf(`${info.task}-cost`),
  };
  const reliability = ReliabilityChart({
    html,
    entries,
    title: RELIABILITY_TITLE,
    controls: controls.seriesOf(info.task),
  });
  return PageShell({
    html,
    controls,
    header: [html.h1.class("text-2xl font-bold").children(info.label), MethodLink(html)],
    children: [
      NoteList({ html, notes: notesOf(info) }),
      ...TaskTables({ html, task: info, entries, controls }),
      TaskCharts({ html, entries, hovers }),
      Section({
        html,
        id: "calibration",
        title: RELIABILITY_TITLE,
        children: [NoteList({ html, notes: RELIABILITY_NOTES }), reliability],
      }),
    ],
  });
};
