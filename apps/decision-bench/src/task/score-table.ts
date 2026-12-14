import type { LocalizedText } from "@masseater.dev/plover";
import { verbatim } from "@masseater.dev/plover";

import { METRIC_NAMES, percent, percentSign, withInterval } from "#/benchmark/index.ts";
import type { TaskEntry, TaskInfo } from "#/benchmark/index.ts";
import { messages } from "#/config/index.ts";
import type { TableColumn } from "#/sort-table/index.ts";

import type { TaskTable } from "./task-entry.ts";

const missing = (): LocalizedText => verbatim("-");

/** @hime5 decision-bench.score-table.bottom */
const BOTTOM = -1;

const scored =
  (value: (entry: TaskEntry) => LocalizedText) =>
  (entry: TaskEntry): LocalizedText => {
    if (entry.result.support === "unsupported") {
      return missing();
    }
    return value(entry);
  };

const pairValue = ({ result }: TaskEntry): number => {
  if (result.test.pairs.status === "unavailable") {
    return BOTTOM;
  }
  return result.test.pairs.accuracy;
};

const pairText = ({ result }: TaskEntry): LocalizedText => {
  if (result.test.pairs.status === "unavailable") {
    return missing();
  }
  return withInterval({ value: result.test.pairs.accuracy, interval: result.test.pairs.interval });
};

const skillText = ({ result }: TaskEntry): LocalizedText => {
  if (result.support === "unsupported") {
    return messages.text("unsupported");
  }
  return withInterval({ value: result.test.skill, interval: result.test.skillInterval });
};

const columnsOf = (task: Readonly<TaskInfo>): readonly TableColumn<TaskEntry>[] => [
  {
    id: "skill",
    header: messages.text("skillInterval"),
    sortValue: ({ result }) => result.test.skill,
    display: skillText,
  },
  {
    id: "raw",
    header: verbatim(METRIC_NAMES[task.metric]),
    sortValue: ({ result }) => result.test.raw,
    display: scored(({ result }) => percent(result.test.raw)),
  },
  {
    id: "accuracy",
    header: messages.text("accuracy"),
    sortValue: ({ result }) => result.test.accuracy,
    display: scored(({ result }) => percent(result.test.accuracy)),
  },
  { id: "pairs", header: messages.text("pairInterval"), sortValue: pairValue, display: pairText },
  {
    id: "coverage",
    header: verbatim("coverage"),
    sortValue: ({ result }) => result.test.coverage,
    display: scored(({ result }) => percentSign(result.test.coverage)),
  },
];

/**
 * @hime5 decision-bench.score-table.score-table
 * @stability experimental
 */
export const SCORE_TABLE: TaskTable = {
  name: "score",
  caption: () => messages.text("scoreCaption"),
  rows: (entries) => entries,
  columns: columnsOf,
};
