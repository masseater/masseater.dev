import type { Octokit } from "@octokit/rest";
import { Array as Arr, Duration, Effect, Option, Schedule, String as Str } from "effect";

import { OWNER } from "#/credential/index.ts";
import {
  BATCH_BRANCH,
  BLOCKED,
  checkOf,
  isMergeable,
  latestChecks,
  unmetChecks,
} from "#/land-queued-pulls/model/index.ts";
import type { GitHubRequestFailed, Check, PullRequest } from "#/land-queued-pulls/model/index.ts";

import { PAGE_SIZE, github } from "./scope.ts";
import type { Scope } from "./scope.ts";

/** @hime5 repositories.open-pulls.unknown */
const UNKNOWN = "unknown";

/** @hime5 repositories.open-pulls.state-retries */
const STATE_RETRIES = 5;

/** @hime5 repositories.open-pulls.pace */
const PACE = Duration.fromInputUnsafe("3 seconds");

/** @hime5 repositories.open-pulls.all-at-once */
const ALL_AT_ONCE = 4;

/** @hime5 repositories.open-pulls.numbered */
type Numbered = Readonly<{ client: Octokit; repo: string; number: number }>;

const read = ({ client, repo, number }: Numbered): Effect.Effect<string, GitHubRequestFailed> =>
  github(() => client.rest.pulls.get({ owner: OWNER, repo, pull_number: number })).pipe(
    Effect.map(({ data }) => data.mergeable_state),
  );

const mergeStateOf = (input: Numbered): Effect.Effect<string> =>
  read(input).pipe(
    Effect.filterOrFail(
      (state) => state !== UNKNOWN,
      () => UNKNOWN,
    ),
    Effect.retry({ schedule: Schedule.spaced(PACE), times: STATE_RETRIES }),
    Effect.catchTag("GitHubRequestFailed", (failure) =>
      Effect.logWarning("queue.merge_state_failed", failure).pipe(
        Effect.annotateLogs({ repo: input.repo, pull: input.number }),
        Effect.as(UNKNOWN),
      ),
    ),
    Effect.orElseSucceed(() => UNKNOWN),
    Effect.map(Str.toUpperCase),
  );

const commitsOf = ({
  client,
  repo,
  number,
}: Numbered): Effect.Effect<readonly string[], GitHubRequestFailed> =>
  github(() =>
    client.paginate(client.rest.pulls.listCommits, {
      owner: OWNER,
      repo,
      pull_number: number,
      per_page: PAGE_SIZE,
    }),
  ).pipe(Effect.map(Arr.map(({ sha }) => sha)));

/** @hime5 repositories.open-pulls.head */
export type Head = Readonly<{ scope: Scope; head: string; required: ReadonlySet<string> }>;

const jobsOf = (
  { client, repo }: Scope,
  runId: number,
): Effect.Effect<readonly Check[], GitHubRequestFailed> =>
  github(() =>
    client.paginate(client.rest.actions.listJobsForWorkflowRun, {
      owner: OWNER,
      repo,
      run_id: runId,
      per_page: PAGE_SIZE,
    }),
  ).pipe(Effect.map(Arr.map(checkOf)));

export const checksOf = ({
  scope,
  head,
  required,
}: Head): Effect.Effect<readonly Check[], GitHubRequestFailed> =>
  github(() =>
    scope.client.paginate(scope.client.rest.actions.listWorkflowRunsForRepo, {
      owner: OWNER,
      repo: scope.repo,
      head_sha: head,
      per_page: PAGE_SIZE,
    }),
  ).pipe(
    Effect.flatMap((runs) =>
      Effect.forEach(runs, (run) => jobsOf(scope, run.id), { concurrency: 1 }),
    ),
    Effect.map((jobs) => latestChecks({ entries: Arr.flatten(jobs), required })),
  );

type Listed = Awaited<ReturnType<Octokit["rest"]["pulls"]["list"]>>["data"][number];

/** @hime5 repositories.open-pulls.details */
type Details = Readonly<{
  state: string;
  commits: readonly string[];
  checks: readonly Check[];
  required: ReadonlySet<string>;
}>;

const detailsOf = (
  scope: Scope,
  pull: Listed,
  required: ReadonlySet<string>,
): Effect.Effect<Details, GitHubRequestFailed> =>
  Effect.all(
    {
      state: mergeStateOf({ client: scope.client, repo: scope.repo, number: pull.number }),
      commits: commitsOf({ client: scope.client, repo: scope.repo, number: pull.number }),
      checks: checksOf({ scope, head: pull.head.sha, required }),
    },
    { concurrency: "unbounded" },
  ).pipe(Effect.map((details) => ({ ...details, required })));

const stateOf = (pull: Listed, details: Details): string => {
  if (pull.draft === true) {
    return "DRAFT";
  }
  if (isMergeable(details) && Arr.isReadonlyArrayNonEmpty(unmetChecks(details))) {
    return BLOCKED;
  }
  return details.state;
};

const toPull = (pull: Listed, details: Details): PullRequest => ({
  number: pull.number,
  title: pull.title,
  draft: pull.draft === true,
  branch: pull.head.ref,
  head: pull.head.sha,
  base: pull.base.ref,
  createdAt: pull.created_at,
  updatedAt: pull.updated_at,
  state: stateOf(pull, details),
  bot: Option.fromNullishOr(pull.user).pipe(Option.exists((user) => user.type === "Bot")),
  autoMerge: pull.auto_merge !== null,
  nodeId: pull.node_id,
  commits: details.commits,
  checks: details.checks,
});

/** @hime5 repositories.open-pulls.open */
export type Open = Readonly<{ scope: Scope; required: ReadonlySet<string> }>;

export const listOpenPulls = ({
  scope,
  required,
}: Open): Effect.Effect<readonly PullRequest[], GitHubRequestFailed> =>
  github(() =>
    scope.client.paginate(scope.client.rest.pulls.list, {
      owner: OWNER,
      repo: scope.repo,
      state: "open",
      per_page: PAGE_SIZE,
    }),
  ).pipe(
    Effect.map(Arr.filter((pull) => pull.head.ref !== BATCH_BRANCH)),
    Effect.flatMap((listed) =>
      Effect.forEach(
        listed,
        (pull) =>
          detailsOf(scope, pull, required).pipe(Effect.map((details) => toPull(pull, details))),
        { concurrency: ALL_AT_ONCE },
      ),
    ),
  );
