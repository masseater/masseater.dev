import jaBenchJson from "@ocr-decide/measurements/ja-bench";
import { JaBenchSummarySchema } from "@ocr-decide/measurements/ja-bench-schema";
import { Effect, Schema } from "effect";
import { Query } from "effect/ui";

/** @stability experimental */
export class GetJaBench extends Query.Service<GetJaBench>()("measurements/GetJaBench", {
  success: JaBenchSummarySchema,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 ocr-decide.get-ja-bench.get-ja-bench-layer
 * @stability experimental
 */
export const getJaBenchLayer = GetJaBench.toLayer(
  Effect.succeed(() =>
    Schema.decodeUnknownEffect(JaBenchSummarySchema)(jaBenchJson).pipe(Effect.orDie),
  ),
);
