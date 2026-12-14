import type { LocalizedText } from "@masseater.dev/plover";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { tintOf, displayText } from "#/benchmark/index.ts";
import type { ModelSeries } from "#/benchmark/index.ts";
import type { TaskEntry, TaskInfo } from "#/benchmark/index.ts";
import { messages } from "#/config/index.ts";
import { sortingOf } from "#/page-shell/index.ts";
import type { PageControls } from "#/page-shell/index.ts";
import { SortableTable } from "#/sort-table/index.ts";
import type { TableColumn } from "#/sort-table/index.ts";

/**
 * @hime5 decision-bench.task-entry.task-table
 * @stability experimental
 */
export type TaskTable = Readonly<{
  name: string;
  caption: () => LocalizedText;
  rows: (entries: readonly TaskEntry[]) => readonly TaskEntry[];
  columns: (task: TaskInfo) => readonly TableColumn<TaskEntry>[];
}>;

const taskEntryKey = ({ model }: TaskEntry): string => model.model;
const taskEntryColor = ({ model }: TaskEntry): ModelSeries => tintOf(model.model);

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
}>): HtmlElement<Msg, "div"> =>
  SortableTable({
    html,
    ...sortingOf({ controls, id: `${table.name}-${task.task}` }),
    caption: table.caption(),
    label: messages.text("model"),
    rows: table.rows(entries),
    keyOf: taskEntryKey,
    tintOf: taskEntryColor,
    labelOf: displayText,
    columns: table.columns(task),
  });
