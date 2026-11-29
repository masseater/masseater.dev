import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

import { displayLabel, decimal, usd } from "#/entities/benchmark/index.ts";
import type { TaskEntry, TaskInfo } from "#/entities/benchmark/index.ts";
import type { TableColumn } from "#/features/sort-table/index.ts";
import { SortableTable } from "#/features/sort-table/index.ts";
import { sortingOf } from "#/widgets/page-shell/index.ts";
import type { PageControls } from "#/widgets/page-shell/index.ts";

import { taskEntryColor, taskEntryKey } from "./task-entry.ts";

const CAPTION = "確信度・速度・費用";
const LABEL = "モデル";

const MISSING = "-";
const BOTTOM = -1;

type Calibration = "ece" | "brier";

const calibrationValue =
  (key: Calibration) =>
  ({ result }: TaskEntry): number => {
    if (result.test.calibration.status === "unavailable") {
      return BOTTOM;
    }
    return result.test.calibration[key];
  };

const calibrationText =
  (key: Calibration) =>
  ({ result }: TaskEntry): string => {
    if (result.test.calibration.status === "unavailable") {
      return MISSING;
    }
    return decimal(result.test.calibration[key]);
  };

const supportedOf = (entries: readonly TaskEntry[]): readonly TaskEntry[] =>
  pipe(
    entries,
    Arr.filter(({ result }) => result.support === "supported"),
  );

const COLUMNS: readonly TableColumn<TaskEntry>[] = [
  { id: "ece", header: "ECE", sortValue: calibrationValue("ece"), display: calibrationText("ece") },
  {
    id: "brier",
    header: "Brier",
    sortValue: calibrationValue("brier"),
    display: calibrationText("brier"),
  },
  {
    id: "latency",
    header: "p50 / p95 ms",
    sortValue: ({ result }) => result.p50Ms,
    display: ({ result }) => `${result.p50Ms} / ${result.p95Ms}`,
  },
  {
    id: "cost",
    header: "タスク全体の費用",
    sortValue: ({ result }) => result.costUsd,
    display: ({ result }) => usd(result.costUsd),
  },
];

/** @stability experimental */
export const ProfileTable = <Msg>({
  html,
  task,
  entries,
  controls,
}: Readonly<{
  html: Html.H<Msg>;
  task: TaskInfo;
  entries: readonly TaskEntry[];
  controls: PageControls<Msg>;
}>): HtmlElement<Msg, "section"> =>
  SortableTable({
    html,
    ...sortingOf({ controls, id: `profile-${task.task}` }),
    caption: CAPTION,
    label: LABEL,
    rows: supportedOf(entries),
    keyOf: taskEntryKey,
    colorOf: taskEntryColor,
    labelOf: displayLabel,
    columns: COLUMNS,
  });
