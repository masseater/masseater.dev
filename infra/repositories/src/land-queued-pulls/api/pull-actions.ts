import { Array as Arr, Duration, Effect, Option, Schedule, String as Str, pipe } from "effect";

import { OWNER } from "#/credential/index.ts";
import type { Found, GitHubRequestFailed, PullRequest } from "#/land-queued-pulls/model/index.ts";
import { squashBody } from "#/land-queued-pulls/model/index.ts";

import { PAGE_SIZE, github, info, warn } from "./scope.ts";
import type { Scope } from "./scope.ts";

/** @hime5 repositories.pull-actions.squash */
const SQUASH = "squash";

/** @hime5 repositories.pull-actions.merge-retries */
const MERGE_RETRIES = 3;

/** @hime5 repositories.pull-actions.pace */
const PACE = Duration.fromInputUnsafe("3 seconds");

/** @hime5 repositories.pull-actions.branch */
export type Branch = Readonly<{ scope: Scope; branch: string }>;

/** @hime5 repositories.pull-actions.moved */
export type Moved = Readonly<{ scope: Scope; pull: PullRequest }>;

/** @hime5 repositories.pull-actions.reported */
export type Reported = Readonly<{ scope: Scope; found: Found }>;

const marker = (pull: PullRequest, kind: string): string =>
  `<!-- update-branches:${kind}:${pull.head} -->`;

const kindOf = (pull: PullRequest): string => {
  if (pull.state === "DIRTY") {
    return "DIRTY";
  }
  return "FAILED";
};

const commentOn = ({ pull, reason }: Found): string =>
  `${marker(pull, kindOf(pull))}\nThe merge queue skips this pull request because ${reason}. Every pull request that is not a draft joins the queue by itself, so nothing needs turning on: fix it on this branch and push, and the queue merges it on its own. Make it a draft to keep it out of the queue.`;

export const wasMerged = ({ scope, branch }: Branch): Effect.Effect<boolean, GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.pulls.list({
      owner: OWNER,
      repo: scope.repo,
      state: "closed",
      head: `${OWNER}:${branch}`,
      per_page: PAGE_SIZE,
    }),
  ).pipe(
    Effect.map(({ data }) =>
      pipe(
        data,
        Arr.some((closed) => closed.merged_at !== null),
      ),
    ),
  );

export const retarget = ({ scope, pull }: Moved): Effect.Effect<void, GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.pulls.update({
      owner: OWNER,
      repo: scope.repo,
      pull_number: pull.number,
      base: scope.defaultBranch,
    }),
  ).pipe(
    Effect.andThen(
      info({ event: "queue.retargeted", fields: { repo: scope.repo, pull: pull.number } }),
    ),
  );

/** @hime5 repositories.pull-actions.disable-auto-merge */
const DISABLE_AUTO_MERGE = `mutation($id: ID!) {
  disablePullRequestAutoMerge(input: { pullRequestId: $id }) { clientMutationId }
}`;

export const disableAutoMerge = ({ scope, pull }: Moved): Effect.Effect<void> =>
  github(() => scope.client.graphql(DISABLE_AUTO_MERGE, { id: pull.nodeId })).pipe(
    Effect.andThen(
      warn({
        event: "queue.auto_merge_disabled",
        fields: { repo: scope.repo, pull: pull.number },
      }),
    ),
    Effect.catchCause((cause) => Effect.logWarning("queue.disable_auto_merge_failed", cause)),
  );

const knownComment = ({ scope, found }: Reported): Effect.Effect<boolean, GitHubRequestFailed> =>
  github(() =>
    scope.client.paginate(scope.client.rest.issues.listComments, {
      owner: OWNER,
      repo: scope.repo,
      issue_number: found.pull.number,
      per_page: PAGE_SIZE,
    }),
  ).pipe(
    Effect.map((comments) =>
      pipe(
        comments,
        Arr.some((comment) =>
          Str.includes(marker(found.pull, kindOf(found.pull)))(comment.body ?? ""),
        ),
      ),
    ),
  );

const post = ({ scope, found }: Reported): Effect.Effect<void, GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.issues.createComment({
      owner: OWNER,
      repo: scope.repo,
      issue_number: found.pull.number,
      body: commentOn(found),
    }),
  ).pipe(
    Effect.andThen(
      warn({
        event: "queue.skipped",
        fields: { repo: scope.repo, pull: found.pull.number, reason: found.reason },
      }),
    ),
  );

export const report = (input: Reported): Effect.Effect<void> =>
  knownComment(input).pipe(
    Effect.flatMap((known) => {
      if (known) {
        return Effect.void;
      }
      return post(input);
    }),
    Effect.catchCause((cause) => Effect.logWarning("queue.report_failed", cause)),
  );

export const updateBranch = ({ scope, found }: Reported): Effect.Effect<void> =>
  github(() =>
    scope.client.rest.pulls.updateBranch({
      owner: OWNER,
      repo: scope.repo,
      pull_number: found.pull.number,
      expected_head_sha: found.pull.head,
    }),
  ).pipe(
    Effect.andThen(
      info({
        event: "queue.updated_branch",
        fields: { repo: scope.repo, pull: found.pull.number, reason: found.reason },
      }),
    ),
    Effect.catchCause((cause) => Effect.logWarning("queue.update_branch_failed", cause)),
  );

export const commitMessages = ({
  scope,
  pull,
}: Moved): Effect.Effect<readonly string[], GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.pulls.listCommits({
      owner: OWNER,
      repo: scope.repo,
      pull_number: pull.number,
      per_page: PAGE_SIZE,
    }),
  ).pipe(
    Effect.map(({ data }) =>
      pipe(
        data,
        Arr.map(({ commit }) => commit.message),
      ),
    ),
  );

export const merge = ({ scope, pull }: Moved): Effect.Effect<Option.Option<string>> =>
  commitMessages({ scope, pull }).pipe(
    Effect.flatMap((messages) =>
      github(() =>
        scope.client.rest.pulls.merge({
          owner: OWNER,
          repo: scope.repo,
          pull_number: pull.number,
          merge_method: SQUASH,
          sha: pull.head,
          commit_title: `${pull.title} (#${String(pull.number)})`,
          commit_message: squashBody(messages),
        }),
      ),
    ),
    Effect.retry({ schedule: Schedule.spaced(PACE), times: MERGE_RETRIES }),
    Effect.map(({ data }) => Option.some(data.sha)),
    Effect.catchCause((cause) =>
      Effect.logWarning("queue.merge_failed", cause).pipe(Effect.as(Option.none<string>())),
    ),
  );
