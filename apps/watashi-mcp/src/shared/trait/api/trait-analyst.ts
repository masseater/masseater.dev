import { Context } from "effect";
import type { Effect } from "effect";

import type { AnalystFailed } from "#/shared/trait/model/analyst-failed.ts";
import type {
  AnalysisRequestValue,
  AnalysisResultValue,
} from "#/shared/trait/model/trait-analysis.ts";

export class TraitAnalyst extends Context.Service<
  TraitAnalyst,
  {
    readonly analyze: (
      request: AnalysisRequestValue,
    ) => Effect.Effect<AnalysisResultValue, AnalystFailed>;
  }
>()("watashi-mcp/shared/trait/api/trait-analyst/TraitAnalyst") {}
