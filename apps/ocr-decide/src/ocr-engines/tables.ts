import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import type { EngineRun, JaBenchSummary } from "@ocr-decide/measurements/ja-bench-schema";
import { Array as Arr, pipe } from "effect";

import { messages } from "#/messages.ts";
import { dollars, percent, seconds } from "#/ui/index.ts";
import type { Column } from "#/ui/index.ts";

/** @hime5 ocr-decide.ocr-engines.tables.second-digits */
const SECOND_DIGITS = 2;

/** @hime5 ocr-decide.ocr-engines.tables.none */
const NONE = 0;

/**
 * @hime5 ocr-decide.ocr-engines.tables.engine-column
 * @stability experimental
 */
export type EngineColumn = Column<EngineRun>;

/**
 * @hime5 ocr-decide.ocr-engines.tables.table
 * @stability experimental
 */
export interface Table {
  readonly id: string;
  readonly title: LocalizedText;
  readonly columns: readonly EngineColumn[];
}

const overall = (): Table => ({
  id: "overall",
  title: messages.text("enginesOverall"),
  columns: [
    {
      id: "accuracy",
      label: messages.text("enginesAccuracy"),
      cell: (run) => percent(run.accuracy),
    },
    { id: "char-f1", label: messages.text("enginesCharF1"), cell: (run) => percent(run.charF1) },
    {
      id: "seconds",
      label: messages.text("enginesSeconds"),
      cell: (run) => seconds(run.secondsPerPage, SECOND_DIGITS),
    },
    { id: "cost", label: messages.text("enginesCost"), cell: (run) => dollars(run.usdPerPage) },
    { id: "machine", label: messages.text("enginesMachine"), cell: (run) => verbatim(run.machine) },
  ],
});

const categoryTable = ({
  summary,
  id,
  title,
}: Readonly<{ summary: JaBenchSummary; id: string; title: LocalizedText }>): Table => ({
  id,
  title,
  columns: pipe(
    summary.categories,
    Arr.filter(({ source }) => source === id),
    Arr.map((category) => ({
      id: category.id,
      label: verbatim(category.label),
      cell: (run: EngineRun) => percent(run.byCategory[category.id] ?? NONE),
    })),
  ),
});

/** @stability experimental */
export const tablesOf = (summary: JaBenchSummary): readonly Table[] => [
  overall(),
  categoryTable({ summary, id: "synthetic", title: messages.text("enginesSynthetic") }),
  categoryTable({ summary, id: "jawildtext", title: messages.text("enginesJaWildText") }),
];
