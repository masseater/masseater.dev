import { Clock, Effect, Path } from "effect";
import { Command, Flag } from "effect/cli";

import { repositoryOf } from "#/api/index.ts";
import { downloadCiTraces } from "#/time-spans/index.ts";

import { daysFlag, outFlag, topFlag } from "./flags.ts";
import { sinceDays } from "./since-days.ts";
import { reportSpans } from "./span-report.ts";

/** @hime5 work-metrics.ci-command.default-workflow */
const DEFAULT_WORKFLOW = "verify.yml";

/** @hime5 work-metrics.ci-command.repository-flag */
const repositoryFlag = Flag.String("repo");

/** @hime5 work-metrics.ci-command.workflow-flag */
const workflowFlag = Flag.String("workflow").pipe(Flag.withDefault(DEFAULT_WORKFLOW));

const runCi = Effect.fn(function* runCi(
  input: Readonly<{ repo: string; workflow: string; days: number; out: string; top: number }>,
) {
  const path = yield* Path.Path;
  const now = yield* Clock.currentTimeMillis;
  const directories = yield* downloadCiTraces({
    repository: repositoryOf(input.repo),
    workflow: input.workflow,
    since: sinceDays(input.days)(now),
    into: path.join(input.out, "ci-traces"),
  });
  yield* reportSpans({
    dir: directories,
    out: input.out,
    top: input.top,
    title: `Time per span of ${input.workflow}, last ${String(input.days)} days`,
  });
});

/**
 * @hime5 work-metrics.ci-command.ci-command
 * @internal
 */
export const ciCommand = Command.make(
  "ci",
  { repo: repositoryFlag, workflow: workflowFlag, days: daysFlag, out: outFlag, top: topFlag },
  runCi,
).pipe(
  Command.withDescription(
    "Downloads the ci.jsonl artifact of each recent run of a workflow and prints the time per queued, job, step, composite action and vp task span",
  ),
);
