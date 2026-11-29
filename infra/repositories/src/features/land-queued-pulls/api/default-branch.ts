import { Array as Arr, Effect, Option, Schema, pipe } from "effect";

import { OWNER } from "#/entities/credential/index.ts";

import type { Scope } from "./scope.ts";
import { PAGE_SIZE } from "./scope.ts";

const VERIFY_WORKFLOW = "verify.yml";
const VERIFY_JOB = "verify";
const RECENT_RUNS = 10;
const COMPLETED = "completed";
const UNSETTLED: ReadonlySet<string> = new Set(["cancelled", "skipped"]);
const RED: ReadonlySet<string> = new Set(["failure", "startup_failure", "timed_out"]);

const CheckContext = Schema.Struct({ context: Schema.String });

const RequiredChecks = Schema.Struct({
  type: Schema.Literal("required_status_checks"),
  parameters: Schema.Struct({ required_status_checks: Schema.Array(CheckContext) }),
});

const isRequiredChecks = Schema.is(RequiredChecks);

export const requiredChecks = ({
  client,
  repo,
  defaultBranch,
}: Scope): Effect.Effect<ReadonlySet<string>> =>
  Effect.promise(() =>
    client.paginate(client.rest.repos.getBranchRules, {
      owner: OWNER,
      repo,
      branch: defaultBranch,
      per_page: PAGE_SIZE,
    }),
  ).pipe(
    Effect.map((rules) =>
      pipe(
        rules,
        Arr.filter(isRequiredChecks),
        Arr.flatMap((rule) => rule.parameters.required_status_checks),
        Arr.map(({ context }) => context),
        (contexts) => new Set(contexts),
      ),
    ),
    Effect.orElseSucceed(() => new Set<string>()),
  );

type Verdict = Readonly<{ conclusion: string; url: string }>;

const settledVerify = (
  { client, repo }: Scope,
  runId: number,
): Effect.Effect<Option.Option<Verdict>> =>
  Effect.promise(() =>
    client.rest.actions.listJobsForWorkflowRun({
      owner: OWNER,
      repo,
      run_id: runId,
      per_page: PAGE_SIZE,
    }),
  ).pipe(
    Effect.map(({ data }) =>
      pipe(
        data.jobs,
        Arr.findFirst(
          (job) =>
            job.name === VERIFY_JOB &&
            job.status === COMPLETED &&
            !UNSETTLED.has(job.conclusion ?? ""),
        ),
        Option.map((job) => ({ conclusion: job.conclusion ?? "", url: job.html_url ?? "" })),
      ),
    ),
  );

const firstSettled = (
  scope: Scope,
  runIds: readonly number[],
): Effect.Effect<Option.Option<Readonly<{ conclusion: string; url: string }>>> =>
  Arr.match(runIds, {
    onEmpty: () => Effect.succeedNone,
    onNonEmpty: ([first, ...rest]) =>
      settledVerify(scope, first).pipe(
        Effect.flatMap(
          Option.match({
            onNone: () => firstSettled(scope, rest),
            onSome: (job) => Effect.succeedSome(job),
          }),
        ),
      ),
  });

export const redVerify = (scope: Scope): Effect.Effect<Option.Option<string>> =>
  Effect.promise(() =>
    scope.client.rest.actions.listWorkflowRuns({
      owner: OWNER,
      repo: scope.repo,
      workflow_id: VERIFY_WORKFLOW,
      branch: scope.defaultBranch,
      per_page: RECENT_RUNS,
    }),
  ).pipe(
    Effect.flatMap(({ data }) =>
      firstSettled(
        scope,
        pipe(
          data.workflow_runs,
          Arr.map((run) => run.id),
        ),
      ),
    ),
    Effect.map((latest) =>
      pipe(
        latest,
        Option.filter((job) => RED.has(job.conclusion)),
        Option.map((job) => job.url),
      ),
    ),
    Effect.orElseSucceed(() => Option.none<string>()),
  );
