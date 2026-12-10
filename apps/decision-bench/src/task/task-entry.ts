import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { colorOf, displayLabel } from "#/benchmark/index.ts";
import type { TaskEntry, TaskInfo } from "#/benchmark/index.ts";
import { sortingOf } from "#/page-shell/index.ts";
import type { PageControls } from "#/page-shell/index.ts";
import { SortableTable } from "#/sort-table/index.ts";
import type { TableColumn } from "#/sort-table/index.ts";

/** @hime5 decision-bench.task-entry.label */
const LABEL = "モデル";

/** @hime5 decision-bench.task-entry.task-table */
export type TaskTable = Readonly<{
  name: string;
  caption: string;
  rows: (entries: readonly TaskEntry[]) => readonly TaskEntry[];
  columns: (task: TaskInfo) => readonly TableColumn<TaskEntry>[];
}>;

const taskEntryKey = ({ model }: TaskEntry): string => model.model;
const taskEntryColor = ({ model }: TaskEntry): string => colorOf(model.model);

/** @stability experimental */
export const TaskEntryTable = <Msg>({
  html,
  table,
  task,
  entries,
  controls,
}: Readonly<{
  html: Html.H<Msg>;
  table: TaskTable;
  task: TaskInfo;
  entries: readonly TaskEntry[];
  controls: PageControls<Msg>;
}>): HtmlElement<Msg, "section"> =>
  SortableTable({
    html,
    ...sortingOf({ controls, id: `${table.name}-${task.task}` }),
    caption: table.caption,
    label: LABEL,
    rows: table.rows(entries),
    keyOf: taskEntryKey,
    colorOf: taskEntryColor,
    labelOf: displayLabel,
    columns: table.columns(task),
  });
