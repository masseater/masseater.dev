import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import type { Run, Summary } from "@ocr-decide/measurements/schema";
import { Array as Arr, pipe } from "effect";

import { messages } from "#/messages.ts";
import { dollars, percent } from "#/ui/index.ts";
import type { Column } from "#/ui/index.ts";

import { rateIn, secondsOf } from "./summary.ts";

/**
 * @hime5 ocr-decide.measurements.tables.run-column
 * @stability experimental
 */
export type RunColumn = Column<Run>;

/**
 * @hime5 ocr-decide.measurements.tables.table
 * @stability experimental
 */
export interface Table {
  readonly id: string;
  readonly title: LocalizedText;
  readonly columns: readonly RunColumn[];
}

const overall = (): Table => ({
  id: "overall",
  title: messages.text("measurementsOverall"),
  columns: [
    {
      id: "accuracy",
      label: messages.text("measurementsAccuracy"),
      cell: (run) => percent(run.accuracy),
    },
    {
      id: "seconds",
      label: messages.text("measurementsSeconds"),
      cell: (run) => secondsOf(run.secondsPerDocument),
    },
    {
      id: "cost",
      label: messages.text("measurementsCost"),
      cell: (run) => dollars(run.usdPerDocument),
    },
  ],
});

/** @stability experimental */
export const tablesOf = (summary: Summary): readonly Table[] => [
  overall(),
  {
    id: "group",
    title: messages.text("measurementsByGroup"),
    columns: pipe(
      summary.groups,
      Arr.map(({ id, label }) => ({
        id,
        label: verbatim(label),
        cell: (run: Run) => rateIn({ rates: run.byGroup, id }),
      })),
    ),
  },
  {
    id: "field",
    title: messages.text("measurementsByField"),
    columns: pipe(
      summary.fields,
      Arr.map(({ id, label }) => ({
        id,
        label: verbatim(label),
        cell: (run: Run) => rateIn({ rates: run.byField, id }),
      })),
    ),
  },
];
