import type { LocalizedText } from "@masseater.dev/plover";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";

import { decimal, usd } from "#/benchmark/index.ts";
import type { TaskEntry } from "#/benchmark/index.ts";
import { messages } from "#/config/index.ts";
import type { TableColumn } from "#/sort-table/index.ts";

import type { TaskTable } from "./task-entry.ts";

const missing = (): LocalizedText => verbatim("-");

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
  ({ result }: TaskEntry): LocalizedText => {
    if (result.test.calibration.status === "unavailable") {
      return missing();
    }
    return decimal(result.test.calibration[key]);
  };

const supportedOf = (entries: readonly TaskEntry[]): readonly TaskEntry[] =>
  pipe(
    entries,
    Arr.filter(({ result }) => result.support === "supported"),
  );

const columns = (): readonly TableColumn<TaskEntry>[] => [
  {
    id: "ece",
    header: verbatim("ECE"),
    sortValue: calibrationValue("ece"),
    display: calibrationText("ece"),
  },
  {
    id: "brier",
    header: verbatim("Brier"),
    sortValue: calibrationValue("brier"),
    display: calibrationText("brier"),
  },
  {
    id: "latency",
    header: verbatim("p50 / p95 ms"),
    sortValue: ({ result }) => result.p50Ms,
    display: ({ result }) => messages.text("latencies", { p50: result.p50Ms, p95: result.p95Ms }),
  },
  {
    id: "cost",
    header: messages.text("taskCost"),
    sortValue: ({ result }) => result.costUsd,
    display: ({ result }) => usd(result.costUsd),
  },
];

/**
 * @hime5 decision-bench.profile-table.profile-table
 * @stability experimental
 */
export const PROFILE_TABLE: TaskTable = {
  name: "profile",
  caption: () => messages.text("profileCaption"),
  rows: supportedOf,
  columns: () => columns(),
};
