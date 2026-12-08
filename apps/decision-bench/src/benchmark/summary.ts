import { SummarySchema } from "bench-summary/schema";
import type { Summary } from "bench-summary/schema";
import summaryJson from "bench-summary/summary";
import { Option, Schema } from "effect";

export type ModelResult = Summary["models"][number];
export type TaskResult = ModelResult["tasks"][number];
export type LabelStats = Summary["labeling"][number];

/** @hime5 decision-bench.summary.empty */
const EMPTY: Summary = { generatedAt: "", models: [], labeling: [] };

/** @hime5 decision-bench.summary.summary */
export const summary = Option.getOrElse(
  Schema.decodeUnknownOption(SummarySchema)(summaryJson),
  (): Summary => EMPTY,
);
