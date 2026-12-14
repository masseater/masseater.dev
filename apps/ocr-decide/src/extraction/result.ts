import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { INVOICE_FIELDS } from "@r_masseater/ocr-decide";
import type { FieldValue } from "@r_masseater/ocr-decide";
import { Option, Array as Arr, Record as Rec, Schema, pipe } from "effect";

import { messages } from "#/messages.ts";
import { dollars, seconds } from "#/ui/index.ts";

/** @hime5 ocr-decide.result.second-digits */
const SECOND_DIGITS = 1;

/** @hime5 ocr-decide.result.field-labels */
const FIELD_LABELS: Readonly<Record<string, () => LocalizedText>> = {
  issuer: () => messages.text("fieldIssuer"),
  issueDate: () => messages.text("fieldIssueDate"),
  total: () => messages.text("fieldTotal"),
  tax: () => messages.text("fieldTax"),
  registration: () => messages.text("fieldRegistration"),
};

const labelOf = (id: string, label: string): LocalizedText =>
  pipe(
    Rec.get(FIELD_LABELS, id),
    Option.match({ onNone: () => verbatim(label), onSome: (shown) => shown() }),
  );

/** @hime5 ocr-decide.result.line-schema */
export const LineSchema = Schema.Struct({ label: Schema.String, value: Schema.String });

export type Line = typeof LineSchema.Type;

const textOf = (value: FieldValue | undefined): LocalizedText => {
  const found = Option.fromNullishOr(value);
  if (Option.isSome(found) && found.value.status === "found") {
    return verbatim(found.value.text);
  }
  return messages.text("missing");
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
    Arr.map(({ id, label }) => ({ label: labelOf(id, label), value: textOf(result.values[id]) })),
  ),
  { label: messages.text("seconds"), value: seconds(result.seconds, SECOND_DIGITS) },
  { label: messages.text("cost"), value: dollars(result.costUsd) },
];
