import { Clock, Duration, Effect, Option } from "effect";

import { encodeJson } from "#/db/index.server.ts";
import { ProfileAuthor } from "#/owner-profile/index.ts";
import {
  AnalystFailed,
  analystFailed,
  TraitAnalyst,
  TraitTranslator,
  translatorOf,
} from "#/trait/index.ts";
import type { AnalysisRequestValue, AnalysisResultValue } from "#/trait/index.ts";

import { profileAuthorOf } from "./profile-ai.server.ts";
import type { ProfileModel } from "./profile-ai.server.ts";
import { buildProfile } from "./profile-build.server.ts";
import type { ProfileOutcome, ProfileRunOutcome } from "./profile-save.server.ts";
import { buildStep } from "./trait-build.server.ts";
import type { StepFailure, StepOutcome, StepServices } from "./trait-build.server.ts";
import { TRAIT_MODEL, missingCallText, readTranscript } from "./trait-pi.ts";
import { translateTraits } from "./trait-translate.server.ts";

/** @hime5 watashi-mcp.build-traits.trait-run.answer */
export type Answer = Readonly<{ status: string; reason?: string; messages: readonly unknown[] }>;

/** @hime5 watashi-mcp.build-traits.trait-run.conversation */
export type Conversation = Readonly<{
  pickModel: () => Promise<void>;
  reset: () => Promise<void>;
  prompt: (input: string) => Promise<Answer>;
}>;

/** @hime5 watashi-mcp.build-traits.trait-run.build-summary */
export type BuildSummary = Readonly<{ steps: number; idle: boolean }>;

/** @hime5 watashi-mcp.build-traits.trait-run.run-summary */
export type RunSummary = BuildSummary &
  Readonly<{ translated: number; profile: ProfileRunOutcome }>;

/** @hime5 watashi-mcp.trait-run.server.agent */
const AGENT = "trait-builder";

/** @hime5 watashi-mcp.trait-run.server.budget-minutes */
const BUDGET_MINUTES = 5;

/** @hime5 watashi-mcp.trait-run.server.budget */
const BUDGET = Duration.minutes(BUDGET_MINUTES);

/** @hime5 watashi-mcp.trait-run.server.none-yet */
const NONE_YET = 0;

/** @hime5 watashi-mcp.trait-run.server.one-more */
const ONE_MORE = 1;

const reasonOf = (answer: Answer): string =>
  Option.getOrElse(Option.fromUndefinedOr(answer.reason), () => "");

const missingCall = (answer: Answer): AnalystFailed =>
  AnalystFailed.make({
    message: missingCallText({
      outcome: `${answer.status} ${reasonOf(answer)}`,
      entries: answer.messages,
    }),
  });

const analyze =
  (conversation: Conversation) =>
  (request: AnalysisRequestValue): Effect.Effect<AnalysisResultValue, AnalystFailed> =>
    Effect.gen(function* analyzeSources() {
      const input = yield* encodeJson(request);
      yield* Effect.tryPromise({ try: () => conversation.pickModel(), catch: analystFailed });
      yield* Effect.tryPromise({ try: () => conversation.reset(), catch: analystFailed });
      const answer = yield* Effect.tryPromise({
        try: () => conversation.prompt(input),
        catch: analystFailed,
      });
      const transcript = readTranscript(answer.messages);
      yield* Effect.annotateCurrentSpan({
        "gen_ai.usage.input_tokens": transcript.inputTokens,
        "gen_ai.usage.output_tokens": transcript.outputTokens,
      });
      return yield* Effect.fromOption(transcript.result).pipe(
        Effect.mapError(() => missingCall(answer)),
      );
    }).pipe(
      Effect.withSpan(`invoke_agent ${AGENT}`, {
        kind: "client",
        attributes: {
          "gen_ai.operation.name": "invoke_agent",
          "gen_ai.agent.name": AGENT,
          "gen_ai.provider.name": "cloudflare.workers_ai",
          "gen_ai.request.model": TRAIT_MODEL,
        },
      }),
    );

const analystOf = (conversation: Conversation): TraitAnalyst["Service"] =>
  TraitAnalyst.of({ analyze: analyze(conversation) });

const stepsUntil = (
  deadline: number,
  done: number,
): Effect.Effect<BuildSummary, StepFailure, TraitAnalyst | StepServices> =>
  Effect.gen(function* nextStep() {
    const outcome: StepOutcome = yield* buildStep;
    yield* Effect.logInfo("watashi.traits.step").pipe(Effect.annotateLogs(outcome));
    if (outcome.status === "idle") {
      return { steps: done, idle: true };
    }
    const now = yield* Clock.currentTimeMillis;
    if (now >= deadline) {
      return { steps: done + ONE_MORE, idle: false };
    }
    return yield* stepsUntil(deadline, done + ONE_MORE);
  });

export const buildTraits = ({
  conversation,
  translator,
  ai,
}: Readonly<{
  conversation: Conversation;
  translator: ProfileModel;
  ai: ProfileModel;
}>): Effect.Effect<RunSummary, StepFailure, StepServices> =>
  Effect.gen(function* buildAll() {
    const start = yield* Clock.currentTimeMillis;
    const deadline = start + Duration.toMillis(BUDGET);
    const earlier = yield* translateTraits(deadline);
    const attempted = yield* Effect.exit(stepsUntil(deadline, NONE_YET));
    const later = yield* translateTraits(deadline);
    const profile = yield* buildProfile.pipe(
      Effect.catch((error) =>
        Effect.logWarning("watashi.profile.failed").pipe(
          Effect.annotateLogs({ error }),
          Effect.as("failed" as const),
        ),
      ),
    );
    const built = yield* attempted;
    return { ...built, translated: earlier + later, profile };
  }).pipe(
    Effect.provideService(TraitAnalyst, analystOf(conversation)),
    Effect.provideService(TraitTranslator, translatorOf(translator)),
    Effect.provideService(ProfileAuthor, profileAuthorOf(ai)),
    Effect.withSpan("watashi.traits.build"),
  );
