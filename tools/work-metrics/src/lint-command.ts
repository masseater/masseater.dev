import { Effect, Schema } from "effect";
import { Command } from "effect/cli";

import { writeReport } from "#/output.ts";
import { lintRuleCosts, ruleSummary } from "#/time-lint-rules/index.ts";

import { dirsFlag, outFlag } from "./flags.ts";

/** @hime5 work-metrics.lint-command.rule-row */
const RuleRow = Schema.Struct({
  linter: Schema.String,
  rule: Schema.String,
  runs: Schema.Finite,
  totalMillis: Schema.Finite,
  p50Millis: Schema.Finite,
  p90Millis: Schema.Finite,
  maxMillis: Schema.Finite,
});

const runLint = Effect.fn(function* runLint(
  input: Readonly<{ dir: readonly string[]; out: string }>,
) {
  const costs = yield* lintRuleCosts(input.dir);
  yield* writeReport({
    out: input.out,
    name: "lint",
    codec: Schema.Array(RuleRow),
    value: costs,
    summary: `## Time per lint rule\n\n${ruleSummary(costs)}\n`,
  });
});

/**
 * @hime5 work-metrics.lint-command.lint-command
 * @internal
 */
export const lintCommand = Command.make("lint", { dir: dirsFlag, out: outFlag }, runLint).pipe(
  Command.withDescription(
    "Prints the time per lint rule from the spans that linters send to a collector",
  ),
);
