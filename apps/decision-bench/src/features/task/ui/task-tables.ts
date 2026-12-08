import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { TaskEntry, TaskInfo } from "#/shared/benchmark/index.ts";
import type { PageControls } from "#/shared/page-shell/index.ts";

import { PROFILE_TABLE } from "./profile-table.ts";
import { SCORE_TABLE } from "./score-table.ts";
import { TaskEntryTable } from "./task-entry.ts";

/** @hime5 decision-bench.task-tables.tables */
const TABLES = [SCORE_TABLE, PROFILE_TABLE];

/** @stability experimental */
export const TaskTables = <Msg>({
  html,
  task,
  entries,
  controls,
}: Readonly<{
  html: Html.H<Msg>;
  task: TaskInfo;
  entries: readonly TaskEntry[];
  controls: PageControls<Msg>;
}>): readonly HtmlElement<Msg, "section">[] =>
  pipe(
    TABLES,
    Arr.map((table) => TaskEntryTable({ html, table, task, entries, controls })),
  );
