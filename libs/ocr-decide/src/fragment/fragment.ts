import { Array as Arr, pipe } from "effect";
import type { Bbox } from "tesseract.js";

export type Box = Readonly<Bbox>;

/** @hime5 ocr-decide.fragment.fragment */
export interface Fragment {
  readonly text: string;
  readonly confidence: number;
  readonly box: Box;
}

/** @hime5 ocr-decide.fragment.field */
export interface Field {
  readonly id: string;
  readonly label: string;
  readonly description: string;
}

/** @hime5 ocr-decide.fragment.field-value */
export type FieldValue =
  | Readonly<{ status: "found"; text: string }>
  | Readonly<{ status: "missing" }>;

/** @hime5 ocr-decide.fragment.extraction */
export interface Extraction {
  readonly values: Readonly<Record<string, FieldValue>>;
  readonly costUsd: number;
}

/** @hime5 ocr-decide.fragment.missing */
export const MISSING: FieldValue = { status: "missing" };

export const stateOf = (fragments: readonly Fragment[]): string =>
  pipe(
    fragments,
    Arr.map(({ text }) => text),
    Arr.join("\n"),
  );
