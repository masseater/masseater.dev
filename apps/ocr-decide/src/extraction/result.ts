import { INVOICE_FIELDS } from "@r_masseater/ocr-decide";
import type { FieldValue } from "@r_masseater/ocr-decide";
import { Option, Array as Arr, Schema, pipe } from "effect";

import { COPY } from "#/config/index.ts";

/** @hime5 ocr-decide.result.cost-digits */
const COST_DIGITS = 5;

/** @hime5 ocr-decide.result.second-digits */
const SECOND_DIGITS = 1;

/** @hime5 ocr-decide.result.line-schema */
export const LineSchema = Schema.Struct({ label: Schema.String, value: Schema.String });

export type Line = typeof LineSchema.Type;

const textOf = (value: FieldValue | undefined): string => {
  const found = Option.fromNullishOr(value);
  if (Option.isSome(found) && found.value.status === "found") {
    return found.value.text;
  }
  return COPY.missing;
};

export const linesOf = (
  result: Readonly<{
    values: Readonly<Record<string, FieldValue>>;
    costUsd: number;
    seconds: number;
  }>,
): readonly Line[] => [
  ...pipe(
    INVOICE_FIELDS,
    Arr.map(({ id, label }) => ({ label, value: textOf(result.values[id]) })),
  ),
  { label: COPY.seconds, value: `${result.seconds.toFixed(SECOND_DIGITS)} 秒` },
  { label: COPY.cost, value: `$${result.costUsd.toFixed(COST_DIGITS)}` },
];
