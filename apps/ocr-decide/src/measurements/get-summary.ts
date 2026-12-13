import { SummarySchema } from "@ocr-decide/measurements/schema";
import summaryJson from "@ocr-decide/measurements/summary";
import { Effect, Schema } from "effect";
import { Query } from "effect/ui";

/** @stability experimental */
export class GetSummary extends Query.Service<GetSummary>()("measurements/GetSummary", {
  success: SummarySchema,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 ocr-decide.get-summary.get-summary-layer
 * @stability experimental
 */
export const getSummaryLayer = GetSummary.toLayer(
  Effect.succeed(() => Schema.decodeUnknownEffect(SummarySchema)(summaryJson).pipe(Effect.orDie)),
);
