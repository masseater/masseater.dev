import { Array as Arr, Effect, Option, Schema, pipe } from "effect";

import { OWNER } from "#/entities/credential/index.ts";
import type { GitHubRequestFailed } from "#/features/land-queued-pulls/model/gateway.ts";

import type { Scope } from "./scope.ts";
import { PAGE_SIZE, github } from "./scope.ts";

const VERIFY_WORKFLOW = "verify.yml";
const VERIFY_JOB = "verify";
const RECENT_RUNS = 10;
const COMPLETED = "completed";
const UNSETTLED: ReadonlySet<string> = new Set(["cancelled", "skipped"]);
const NOT_FOUND = 404;
const PLAN_REQUIRED = 403;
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
}: Scope): Effect.Effect<ReadonlySet<string>, GitHubRequestFailed> =>
  github(() =>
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
    Effect.catchIf(
      (failure) => failure.status === PLAN_REQUIRED,
      () => Effect.succeed<ReadonlySet<string>>(new Set()),
    ),
  );

type Verdict = Readonly<{ conclusion: string; url: string }>;

const settledVerify = (
  { client, repo }: Scope,
  runId: number,
): Effect.Effect<Option.Option<Verdict>, GitHubRequestFailed> =>
  github(() =>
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
): Effect.Effect<Option.Option<Verdict>, GitHubRequestFailed> =>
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

export const redVerify = (
  scope: Scope,
): Effect.Effect<Option.Option<string>, GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.actions.listWorkflowRuns({
      owner: OWNER,
      repo: scope.repo,
      workflow_id: VERIFY_WORKFLOW,
      branch: scope.defaultBranch,
      per_page: RECENT_RUNS,
    }),
  ).pipe(
    Effect.map(({ data }) =>
      pipe(
        data.workflow_runs,
        Arr.map((run) => run.id),
      ),
    ),
    Effect.catchIf(
      (failure) => failure.status === NOT_FOUND,
      () => Effect.succeed<readonly number[]>([]),
    ),
    Effect.flatMap((runIds) => firstSettled(scope, runIds)),
    Effect.map((latest) =>
      pipe(
        latest,
        Option.filter((job) => RED.has(job.conclusion)),
        Option.map((job) => job.url),
      ),
    ),
  );
