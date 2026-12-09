import { Array as Arr, pipe } from "effect";

import { decimal, usd } from "#/benchmark/index.ts";
import type { TaskEntry } from "#/benchmark/index.ts";
import type { TableColumn } from "#/sort-table/index.ts";

import type { TaskTable } from "./task-entry.ts";

/** @hime5 decision-bench.profile-table.caption */
const CAPTION = "確信度・速度・費用";

/** @hime5 decision-bench.profile-table.missing */
const MISSING = "-";

/** @hime5 decision-bench.profile-table.bottom */
const BOTTOM = -1;

/** @hime5 decision-bench.profile-table.calibration */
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

/** @hime5 decision-bench.profile-table.columns */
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

/** @hime5 decision-bench.profile-table.profile-table */
export const PROFILE_TABLE: TaskTable = {
  name: "profile",
  caption: CAPTION,
  rows: supportedOf,
  columns: () => COLUMNS,
};
