import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { Array as Arr, Effect, Schema } from "effect";
import { Command } from "effect/cli";

import { usedModels } from "#/find-uses/index.ts";
import { findingsOf } from "#/model-use/index.ts";
import type { Finding } from "#/model-use/index.ts";
import { catalogOf } from "#/read-catalog/index.ts";

const taggedError = Schema.TaggedError;

class ModelsRetiring extends taggedError<ModelsRetiring, { readonly brand: unique symbol }>()(
  "ModelsRetiring",
  {
    findings: Schema.Array(
      Schema.Struct({ model: Schema.String, problem: Schema.String, on: Schema.String }),
    ),
  },
) {}

/** @hime5 workers-ai-check.check.no-failures */
const NO_FAILURES = 0;

const judge = (findings: readonly Finding[]): Effect.Effect<number, ModelsRetiring> =>
  Arr.match(findings, {
    onEmpty: () => Effect.succeed(NO_FAILURES),
    onNonEmpty: (some) => ModelsRetiring.make({ findings: some }),
  });

const checkModels = Effect.fn(function* checkModels() {
  const models = yield* Effect.scoped(usedModels());
  const catalog = yield* catalogOf(models);
  const findings = findingsOf({ models, catalog });
  yield* Effect.logInfo("workersAi.checked").pipe(
    Effect.annotateLogs({ models: Arr.join(models, " "), findings: findings.length }),
  );
  return yield* judge(findings);
});

/**
 * @hime5 workers-ai-check.check.check
 * @internal
 */
export const check = Command.make("workers-ai-check", {}, () => checkModels()).pipe(
  Command.provide(CredentialsFromEnv),
);
