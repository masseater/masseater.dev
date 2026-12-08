import { Array as Arr, pipe } from "effect";

import { colorOf, indexDetail } from "#/shared/benchmark/index.ts";
import type { ModelResult, ChartRow } from "#/shared/benchmark/index.ts";

export const rowsOf = (models: readonly ModelResult[]): readonly ChartRow[] =>
  pipe(
    models,
    Arr.map((model) => ({
      status: "point",
      key: model.model,
      label: model.label,
      color: colorOf(model.model),
      detail: indexDetail(model),
      ratio: model.index,
    })),
  );
