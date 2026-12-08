import { percent } from "bench-summary/schema";
import { Array as Arr, pipe } from "effect";
import { Asterisk, ListChecks, Ruler, Tag } from "lucide";

import { SPLIT_MARK } from "#/shared/benchmark/model/display-label.ts";
import { METRIC_NAMES } from "#/shared/benchmark/model/metric-names.ts";
import type { TaskInfo } from "#/shared/benchmark/model/ranking.ts";
import { summary } from "#/shared/benchmark/model/summary.ts";
import type { LabelStats } from "#/shared/benchmark/model/summary.ts";
import type { Note } from "#/shared/ui/index.ts";

/** @hime5 decision-bench.task-notes.split-note */
const SPLIT_NOTE: Note = {
  icon: Asterisk,
  text: `${SPLIT_MARK} は選択肢ごとに Noul で聞いた結果`,
};

const goldNote = (stats: Readonly<LabelStats>): Note => {
  if ("opusMatchesHuman" in stats) {
    return {
      icon: Tag,
      text: `正解は人のラベル（Opus 5.5 との一致率 ${percent(stats.opusMatchesHuman)}%）`,
    };
  }
  return { icon: Tag, text: "正解は Opus 5.5 が 3 回とも一致したラベル" };
};

const splitNotes = (task: Readonly<TaskInfo>): readonly Note[] => {
  if (task.format === "choice") {
    return [SPLIT_NOTE];
  }
  return [];
};

const count = (value: number): string => value.toLocaleString("ja-JP");

export const notesOf = (task: Readonly<TaskInfo>): readonly Note[] => [
  { icon: Ruler, text: `${METRIC_NAMES[task.metric]} で採点` },
  {
    icon: ListChecks,
    text: `test ${count(task.test)} 件を採点、hard ${count(task.hard)} 件は除外`,
  },
  ...pipe(
    summary.labeling,
    Arr.filter((stats) => stats.task === task.task),
    Arr.map((stats) => goldNote(stats)),
  ),
  ...splitNotes(task),
];
