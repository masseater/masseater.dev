import { Array as Arr, Effect, Schema, pipe } from "effect";
import { Command } from "effect/cli";

import { writeReport } from "#/output.ts";
import { flowOf, histories, summaryOf } from "#/pull-request-flow/index.ts";

import { daysFlag, outFlag, repoFlag } from "./flags.ts";
import { acrossRepositories } from "./repositories.ts";

/** @hime5 work-metrics.pull-requests-command.flow-row */
const FlowRow = Schema.Struct({
  repository: Schema.String,
  number: Schema.Finite,
  totalSeconds: Schema.Finite,
  beforeQueueSeconds: Schema.Finite,
  queueSeconds: Schema.Finite,
  ciSeconds: Schema.Finite,
  queueWaitSeconds: Schema.Finite,
  pushAfterCommitSeconds: Schema.Finite,
  branchUpdates: Schema.Finite,
  ejections: Schema.Finite,
  checkReruns: Schema.Finite,
});

const collect = acrossRepositories(histories);

const runPullRequests = Effect.fn(function* runPullRequests(
  input: Readonly<{ repo: readonly string[]; days: number; out: string }>,
) {
  const found = yield* collect(input);
  const flows = pipe(found, Arr.map(flowOf), Arr.getSomes);
  yield* writeReport({
    out: input.out,
    name: "pull-requests",
    codec: Schema.Array(FlowRow),
    value: flows,
    summary: `## PR open to merge, last ${String(input.days)} days\n\n${summaryOf(flows)}\n`,
  });
});

/**
 * @hime5 work-metrics.pull-requests-command.pull-requests-command
 * @internal
 */
export const pullRequestsCommand = Command.make(
  "pull-requests",
  { repo: repoFlag, days: daysFlag, out: outFlag },
  runPullRequests,
).pipe(
  Command.withDescription(
    "Splits the time from opening each pull request to merging it into queue waits, CI, reruns and removals from the merge queue",
  ),
);
