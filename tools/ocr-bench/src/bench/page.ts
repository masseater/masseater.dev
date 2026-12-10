import { CategoryIdSchema } from "@ocr-decide/measurements/ja-bench-schema";
import type { CategoryId } from "@ocr-decide/measurements/ja-bench-schema";
import { Schema } from "effect";

/** @hime5 ocr-bench.page.synthetic-page-schema */
const SyntheticPageSchema = Schema.Struct({
  id: Schema.String,
  category: CategoryIdSchema,
  font: Schema.String,
  writing: Schema.Literals(["horizontal", "vertical"]),
  condition: Schema.Literals(["clean", "small", "degraded"]),
  tilt: Schema.optional(Schema.Finite),
  lines: Schema.Array(Schema.String),
});

/** @hime5 ocr-bench.page.synthetic-pages-schema */
export const SyntheticPagesSchema = SyntheticPageSchema.pipe(Schema.Array, Schema.fromJsonString);

/** @hime5 ocr-bench.page.ja-wild-text-page-schema */
const JaWildTextPageSchema = Schema.Struct({
  id: Schema.String,
  category: CategoryIdSchema,
  truth: Schema.String,
});

/** @hime5 ocr-bench.page.ja-wild-text-pages-schema */
export const JaWildTextPagesSchema = JaWildTextPageSchema.pipe(Schema.Array, Schema.fromJsonString);

export type SyntheticPage = typeof SyntheticPageSchema.Type;

/** @hime5 ocr-bench.page.page */
export interface Page {
  readonly id: string;
  readonly category: CategoryId;
  readonly truth: string;
  readonly image: string;
}
