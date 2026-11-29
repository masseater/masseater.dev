import { Command } from "@effect/ui";
import { Effect, Option, Schema } from "effect";

import { AnswerSchema, NO_ANSWER, answerOf } from "#/features/pitch-idea/model/answer.ts";
import type { Answer } from "#/features/pitch-idea/model/answer.ts";
import { Claude } from "#/shared/api/index.ts";

/** @stability experimental */
export class InterpretIdea extends Command.Service<InterpretIdea>()("pitch-idea/InterpretIdea", {
  args: { prompt: Schema.String },
  success: AnswerSchema,
}) {
  public static readonly layer = this.toLayer(
    Effect.gen(function* build() {
      const claude = yield* Claude;
      return Effect.fnUntraced(function* interpret({ prompt }: Readonly<{ prompt: string }>) {
        const sample = yield* claude.use("sample");
        if (Option.isNone(sample)) {
          return NO_ANSWER;
        }
        const asked = Effect.tryPromise({
          try: () => sample.value.json(prompt, { modelTier: "quick" }),
          catch: String,
        });
        return yield* asked.pipe(
          Effect.map(answerOf),
          Effect.orElseSucceed((): Answer => NO_ANSWER),
        );
      });
    }),
  );
}
