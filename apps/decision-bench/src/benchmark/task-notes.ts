import { formatNumber, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import { Asterisk, ListChecks, Ruler, Tag } from "lucide";

import { SPLIT_MARK } from "#/benchmark/display-label.ts";
import { percent } from "#/benchmark/format.ts";
import { METRIC_NAMES } from "#/benchmark/metric-names.ts";
import type { TaskInfo } from "#/benchmark/ranking.ts";
import { summary } from "#/benchmark/summary.ts";
import type { LabelStats } from "#/benchmark/summary.ts";
import { messages } from "#/config/index.ts";
import type { Note } from "#/ui/index.ts";

const splitNote = (): Note => ({
  icon: Asterisk,
  text: messages.text("splitNote", { mark: SPLIT_MARK }),
});

const goldNote = (stats: Readonly<LabelStats>): Note => {
  if ("opusMatchesHuman" in stats) {
    return {
      icon: Tag,
      text: messages.text("humanGold", { rate: percent(stats.opusMatchesHuman) }),
    };
  }
  return { icon: Tag, text: messages.text("opusGold") };
};

const splitNotes = (task: Readonly<TaskInfo>): readonly Note[] => {
  if (task.format === "choice") {
    return [splitNote()];
  }
  return [];
};

const count = (value: number): LocalizedText => formatNumber(value);

/** @stability experimental */
export const notesOf = (task: Readonly<TaskInfo>): readonly Note[] => [
  { icon: Ruler, text: messages.text("scoredBy", { metric: METRIC_NAMES[task.metric] }) },
  {
    icon: ListChecks,
    text: messages.text("scoredCount", { test: count(task.test), hard: count(task.hard) }),
  },
  ...pipe(
    summary.labeling,
    Arr.filter((stats) => stats.task === task.task),
    Arr.map((stats) => goldNote(stats)),
  ),
  ...splitNotes(task),
];

/** @stability experimental */
export const taskTitle = (info: TaskInfo): LocalizedText => verbatim(info.label);
