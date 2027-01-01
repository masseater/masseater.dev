import { Effect, Schema } from "effect";
import { Command } from "effect/cli";

import { fixesSummary, translationFixes } from "#/count-translation-fixes/index.ts";
import { writeReport } from "#/output.ts";

import { daysFlag, outFlag, repoFlag } from "./flags.ts";
import { acrossRepositories } from "./repositories.ts";

/** @hime5 work-metrics.translations-command.fixes-row */
const FixesRow = Schema.Struct({
  repository: Schema.String,
  number: Schema.Finite,
  files: Schema.Array(Schema.String),
  translatedLines: Schema.Finite,
  fixedLines: Schema.Finite,
  hunks: Schema.Finite,
  percent: Schema.Finite,
});

const collect = acrossRepositories(translationFixes);

const runTranslations = Effect.fn(function* runTranslations(
  input: Readonly<{ repo: readonly string[]; days: number; out: string }>,
) {
  const fixes = yield* collect(input);
  yield* writeReport({
    out: input.out,
    name: "translations",
    codec: Schema.Array(FixesRow),
    value: fixes,
    summary: `## Hand fixes after PLaMo, last ${String(input.days)} days\n\n${fixesSummary(fixes)}\n`,
  });
});

/**
 * @hime5 work-metrics.translations-command.translations-command
 * @internal
 */
export const translationsCommand = Command.make(
  "translations",
  { repo: repoFlag, days: daysFlag, out: outFlag },
  runTranslations,
).pipe(Command.withDescription("Lists the hand fixes made to PLaMo translations"));
