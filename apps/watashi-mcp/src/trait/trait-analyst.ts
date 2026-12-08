import { Context } from "effect";
import type { Effect } from "effect";

import type { AnalystFailed } from "#/trait/analyst-failed.ts";
import type { AnalysisRequestValue, AnalysisResultValue } from "#/trait/trait-analysis.ts";

export class TraitAnalyst extends Context.Service<
  TraitAnalyst,
  {
    readonly analyze: (
      request: AnalysisRequestValue,
    ) => Effect.Effect<AnalysisResultValue, AnalystFailed>;
  }
>()("watashi-mcp/trait/trait-analyst/TraitAnalyst") {}
