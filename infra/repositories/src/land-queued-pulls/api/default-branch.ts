import { Array as Arr, Effect, Option, Schema, pipe } from "effect";

import { REQUIRED_WORKFLOWS, reusedContextOf } from "#/config/index.ts";
import { OWNER } from "#/credential/index.ts";
import type { GitHubRequestFailed } from "#/land-queued-pulls/model/index.ts";

import type { Scope } from "./scope.ts";
import { PAGE_SIZE, github } from "./scope.ts";

/** @hime5 repositories.default-branch.verify-workflow */
const VERIFY_WORKFLOW = "verify.yml";

/** @hime5 repositories.default-branch.verify-job */
const VERIFY_JOB = "verify";

/** @hime5 repositories.default-branch.active */
const ACTIVE = "active";

/** @hime5 repositories.default-branch.recent-runs */
const RECENT_RUNS = 10;

/** @hime5 repositories.default-branch.completed */
const COMPLETED = "completed";

/** @hime5 repositories.default-branch.unsettled */
const UNSETTLED: ReadonlySet<string> = new Set(["cancelled", "skipped"]);

/** @hime5 repositories.default-branch.not-found */
const NOT_FOUND = 404;

/** @hime5 repositories.default-branch.plan-required */
const PLAN_REQUIRED = 403;

/** @hime5 repositories.default-branch.red */
const RED: ReadonlySet<string> = new Set(["failure", "startup_failure", "timed_out"]);

/** @hime5 repositories.default-branch.check-context */
const CheckContext = Schema.Struct({ context: Schema.String });

/** @hime5 repositories.default-branch.required-checks */
const RequiredChecks = Schema.Struct({
  type: Schema.Literal("required_status_checks"),
  parameters: Schema.Struct({ required_status_checks: Schema.Array(CheckContext) }),
});

const isRequiredChecks = Schema.is(RequiredChecks);

const isActive = (
  { client, repo }: Scope,
  workflow: string,
): Effect.Effect<boolean, GitHubRequestFailed> =>
  github(() => client.rest.actions.getWorkflow({ owner: OWNER, repo, workflow_id: workflow })).pipe(
    Effect.map(({ data }) => data.state === ACTIVE),
    Effect.catchIf(
      (failure) => failure.status === NOT_FOUND,
      () => Effect.succeed(false),
    ),
  );

const declaredChecks = (scope: Scope): Effect.Effect<ReadonlySet<string>, GitHubRequestFailed> =>
  Effect.filter(REQUIRED_WORKFLOWS, (workflow) => isActive(scope, `${workflow}.yml`), {
    concurrency: "unbounded",
  }).pipe(
    Effect.map((workflows) =>
      pipe(
        workflows,
        Arr.map((workflow) => reusedContextOf(workflow)),
        (contexts) => new Set(contexts),
      ),
    ),
  );

export const requiredChecks = (
  scope: Scope,
): Effect.Effect<ReadonlySet<string>, GitHubRequestFailed> =>
  github(() =>
    scope.client.paginate(scope.client.rest.repos.getBranchRules, {
      owner: OWNER,
      repo: scope.repo,
      branch: scope.defaultBranch,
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
      () => declaredChecks(scope),
    ),
  );

/** @hime5 repositories.default-branch.verdict */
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

const latestVerify = (scope: Scope): Effect.Effect<Option.Option<Verdict>, GitHubRequestFailed> =>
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
    Effect.flatMap((runIds) => firstSettled(scope, runIds)),
  );

export const redVerify = (
  scope: Scope,
): Effect.Effect<Option.Option<string>, GitHubRequestFailed> =>
  isActive(scope, VERIFY_WORKFLOW).pipe(
    Effect.flatMap((runs) => {
      if (!runs) {
        return Effect.succeedNone;
      }
      return latestVerify(scope);
    }),
    Effect.map((latest) =>
      pipe(
        latest,
        Option.filter((job) => RED.has(job.conclusion)),
        Option.map((job) => job.url),
      ),
    ),
  );
