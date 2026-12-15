import { Heading } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Option } from "effect";
import { Array as Arr } from "effect";
import type { Html } from "effect/ui/html";
import { MousePointerClick, TrendingDown } from "lucide";

import { ReliabilityChart, TaskCharts, notesOf, taskTitle, tasks } from "#/benchmark/index.ts";
import type { TaskInfo } from "#/benchmark/index.ts";
import { messages } from "#/config/index.ts";
import { visibleEntries } from "#/filter-models/index.ts";
import { PageShell } from "#/page-shell/index.ts";
import type { PageControls } from "#/page-shell/index.ts";
import { MethodLink, NoteList, Section } from "#/ui/index.ts";
import type { Note } from "#/ui/index.ts";

import { TaskTables } from "./task-tables.ts";

const reliabilityNotes = (): readonly Note[] => [
  { icon: TrendingDown, text: messages.text("belowDiagonal") },
  { icon: MousePointerClick, text: messages.text("legendHint") },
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
    title: messages.text("reliabilityTitle"),
    controls: controls.seriesOf(info.task),
  });
  const notesFor = reliabilityNotes();
  return PageShell({
    html,
    controls,
    header: [Heading(html, { level: 1 }).children(taskTitle(info)), MethodLink(html)],
    children: [
      NoteList({ html, notes: notesOf(info) }),
      ...TaskTables({ html, task: info, entries, controls }),
      TaskCharts({ html, entries, hovers }),
      Section({
        html,
        id: "calibration",
        title: messages.text("reliabilityTitle"),
        children: [NoteList({ html, notes: notesFor }), reliability],
      }),
    ],
  });
};
