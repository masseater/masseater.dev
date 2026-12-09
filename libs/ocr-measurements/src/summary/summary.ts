import { METHODS } from "@r_masseater/ocr-decide";
import { Schema } from "effect";

const MethodSchema = Schema.Literals(METHODS);

/** @hime5 ocr-measurements.summary.rate-map-schema */
const RateMapSchema = Schema.Record(Schema.String, Schema.Finite);

/** @hime5 ocr-measurements.summary.run-schema */
const RunSchema = Schema.Struct({
  method: MethodSchema,
  model: Schema.String,
  label: Schema.String,
  accuracy: Schema.Finite,
  byField: RateMapSchema,
  byGroup: RateMapSchema,
  secondsPerDocument: Schema.Finite,
  usdPerDocument: Schema.Finite,
  failed: Schema.Finite,
});

/** @hime5 ocr-measurements.summary.summary-schema */
export const SummarySchema = Schema.Struct({
  generatedAt: Schema.String,
  documents: Schema.Finite,
  generatorModel: Schema.String,
  cutoff: Schema.Finite,
  rereadBelow: Schema.Finite,
  fields: Schema.Array(Schema.Struct({ id: Schema.String, label: Schema.String })),
  groups: Schema.Array(Schema.Struct({ id: Schema.String, label: Schema.String })),
  runs: Schema.Array(RunSchema),
});

export type Method = typeof MethodSchema.Type;

export type Run = typeof RunSchema.Type;

export type Summary = typeof SummarySchema.Type;
