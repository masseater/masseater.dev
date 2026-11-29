import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Option } from "effect";
import { Array as Arr } from "effect";
import { MousePointerClick, TrendingDown } from "lucide";

import { ReliabilityChart, TaskCharts, notesOf, tasks } from "#/entities/benchmark/index.ts";
import type { TaskInfo } from "#/entities/benchmark/index.ts";
import { visibleEntries } from "#/features/filter-models/index.ts";
import { MethodLink, NoteList, Section } from "#/shared/ui/index.ts";
import type { Note } from "#/shared/ui/index.ts";
import { PageShell } from "#/widgets/page-shell/index.ts";
import type { PageControls } from "#/widgets/page-shell/index.ts";

import { ProfileTable } from "./profile-table.ts";
import { ScoreTable } from "./score-table.ts";

const RELIABILITY_TITLE = "確信度と実際の正解率";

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
      ScoreTable({ html, task: info, entries, controls }),
      ProfileTable({ html, task: info, entries, controls }),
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
