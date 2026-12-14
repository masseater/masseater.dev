import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";

import { displayLabel } from "#/benchmark/display-label.ts";
import { colorOf } from "#/benchmark/model-color.ts";
import type { TaskEntry } from "#/benchmark/ranking.ts";

import type { ChartRow } from "./chart-row.ts";
import { taskDetail } from "./model-detail.ts";

/** @stability experimental */
export const skillRows = (entries: readonly TaskEntry[]): readonly ChartRow[] =>
  pipe(
    entries,
    Arr.map((entry): ChartRow => {
      const label = displayLabel(entry);
      if (entry.result.support === "unsupported") {
        return { status: "unsupported", key: entry.model.model, label };
      }
      return {
        status: "interval",
        key: entry.model.model,
        label,
        color: colorOf(entry.model.model),
        detail: taskDetail(entry),
        ratio: entry.result.test.skill,
        interval: entry.result.test.skillInterval,
      };
    }),
  );

/** @stability experimental */
export const skillTitle = (): LocalizedText => verbatim("skill");
