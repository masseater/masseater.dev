import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";
import { TestClock } from "effect/testing";

import { buildStep } from "#/build-traits/index.test.support.ts";
import type { StepFailure, StepOutcome } from "#/build-traits/index.test.support.ts";
import type { ConversationObjects } from "#/conversation/index.server.ts";
import type { Database } from "#/db/index.server.ts";
import type { Embedder } from "#/trait/index.server.ts";
import type { ObservationValue } from "#/trait/index.test.support.ts";
import type { AnalysisRequestValue } from "#/trait/index.ts";
import { TraitAnalyst } from "#/trait/index.ts";

/** @hime5 watashi-mcp.mcp.trait-build.test.support.respond */
export type Respond = (request: AnalysisRequestValue) => readonly ObservationValue[];

/** @hime5 watashi-mcp.mcp.trait-build.test.support.settled */
const SETTLED = "2 minutes";

/** @hime5 watashi-mcp.mcp.trait-build.test.support.no-requests */
const NO_REQUESTS = 0;

/** @hime5 watashi-mcp.mcp.trait-build.test.support.requests */
export const requests: AnalysisRequestValue[] = [];

export const nothing: Respond = () => [];

/** @hime5 watashi-mcp.mcp.trait-build.test.support.forget-requests */
export const forgetRequests = Effect.sync(() => {
  requests.splice(NO_REQUESTS);
});

/** @hime5 watashi-mcp.mcp.trait-build.test.support.settle */
export const settle = TestClock.adjust(SETTLED);

/** @hime5 watashi-mcp.mcp.trait-build.test.support.past-budget */
const PAST_BUDGET = "11 minutes";

/** @hime5 watashi-mcp.mcp.trait-build.test.support.advance-past-budget */
export const pastBudget = TestClock.adjust(PAST_BUDGET);

export const step = (
  respond: Respond,
): Effect.Effect<StepOutcome, StepFailure, Database | Embedder | ConversationObjects> =>
  buildStep.pipe(
    Effect.provideService(
      TraitAnalyst,
      TraitAnalyst.of({
        analyze: (request) =>
          Effect.sync(() => {
            requests.push(request);
            return { observations: respond(request) };
          }),
      }),
    ),
  );

export const drain = (
  respond: Respond,
): Effect.Effect<readonly StepOutcome[], StepFailure, Database | Embedder | ConversationObjects> =>
  Effect.gen(function* drainSteps() {
    yield* settle;
    const outcomes: StepOutcome[] = [];
    let outcome = yield* step(respond);
    while (outcome.status === "progressed") {
      outcomes.push(outcome);
      outcome = yield* step(respond);
    }
    return outcomes;
  });

export const sourceWith =
  (words: string) =>
  (request: AnalysisRequestValue): string =>
    pipe(
      request.sources,
      Arr.findFirst((source) => Str.includes(words)(source.text)),
      Option.match({ onNone: () => "missing", onSome: (source) => source.ref }),
    );

export const sourcesOf = (outcomes: readonly StepOutcome[]): readonly number[] =>
  pipe(
    outcomes,
    Arr.flatMap((outcome) => {
      if (outcome.status === "progressed") {
        return [outcome.sources];
      }
      return [];
    }),
  );

export const requestAt = (index: number): Option.Option<AnalysisRequestValue> =>
  Arr.get(requests, index);
