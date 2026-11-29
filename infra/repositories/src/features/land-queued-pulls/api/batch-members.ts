import { Array as Arr, Effect, Option, pipe } from "effect";

import { OWNER } from "#/entities/credential/index.ts";
import { BATCH_BRANCH } from "#/features/land-queued-pulls/model/batch-pull.ts";
import type { Batch, Member } from "#/features/land-queued-pulls/model/batch-pull.ts";
import type { GitHubRequestFailed } from "#/features/land-queued-pulls/model/gateway.ts";
import type { PullRequest } from "#/features/land-queued-pulls/model/pull-request.ts";

import { github, warn } from "./scope.ts";
import type { Scope } from "./scope.ts";
import { stalenessAgainst } from "./staleness.ts";

const SINGLE = 1;

export const BATCH_REF = `heads/${BATCH_BRANCH}`;

type Pulled = Readonly<{ scope: Scope; pull: PullRequest }>;

export type Opening = Readonly<{ scope: Scope; pulls: readonly PullRequest[] }>;

export type Landing = Readonly<{ scope: Scope; batch: Batch }>;

const squashed = ({ scope, pull }: Pulled): Effect.Effect<Member, GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.repos.merge({
      owner: OWNER,
      repo: scope.repo,
      base: BATCH_BRANCH,
      head: pull.head,
      commit_message: `${pull.title} (#${String(pull.number)})`,
    }),
  ).pipe(
    Effect.flatMap(({ data }) =>
      github(() =>
        scope.client.rest.git.createCommit({
          owner: OWNER,
          repo: scope.repo,
          tree: data.commit.tree.sha,
          parents: pipe(
            data.parents,
            Arr.take(SINGLE),
            Arr.map(({ sha }) => sha),
          ),
          message: `${pull.title} (#${String(pull.number)})`,
        }),
      ),
    ),
    Effect.tap(({ data }) =>
      github(() =>
        scope.client.rest.git.updateRef({
          owner: OWNER,
          repo: scope.repo,
          ref: BATCH_REF,
          sha: data.sha,
          force: true,
        }),
      ),
    ),
    Effect.map(({ data }): Member => ({
      number: pull.number,
      branch: pull.branch,
      head: pull.head,
      squash: data.sha,
    })),
  );

const merged = ({ scope, pull }: Pulled): Effect.Effect<Option.Option<Member>> =>
  squashed({ scope, pull }).pipe(
    Effect.asSome,
    Effect.catchCause((cause) =>
      Effect.logWarning("queue.batch_conflict", cause).pipe(
        Effect.annotateLogs({ repo: scope.repo, pull: pull.number }),
        Effect.as(Option.none<Member>()),
      ),
    ),
  );

const mergeInto = ({ scope, pull }: Pulled): Effect.Effect<Option.Option<Member>> =>
  stalenessAgainst({ scope, pull, against: BATCH_BRANCH }).pipe(
    Effect.flatMap(
      Option.match({
        onSome: (reason) =>
          warn({
            event: "queue.batch_deferred",
            fields: { repo: scope.repo, pull: pull.number, reason },
          }).pipe(Effect.as(Option.none<Member>())),
        onNone: () => merged({ scope, pull }),
      }),
    ),
  );

export const gather = ({ scope, pulls }: Opening): Effect.Effect<readonly Member[]> =>
  Effect.forEach(pulls, (pull) => mergeInto({ scope, pull }), { concurrency: 1 }).pipe(
    Effect.map(Arr.getSomes),
  );

const markOne = ({
  scope,
  member,
}: Readonly<{ scope: Scope; member: Member }>): Effect.Effect<void> =>
  github(() =>
    scope.client.rest.git.getRef({
      owner: OWNER,
      repo: scope.repo,
      ref: `heads/${member.branch}`,
    }),
  ).pipe(
    Effect.flatMap(({ data }) => {
      if (data.object.sha !== member.head) {
        return Effect.void;
      }
      return github(() =>
        scope.client.rest.git.updateRef({
          owner: OWNER,
          repo: scope.repo,
          ref: `heads/${member.branch}`,
          sha: member.squash,
          force: true,
        }),
      ).pipe(Effect.asVoid);
    }),
    Effect.catchCause((cause) =>
      Effect.logWarning("queue.mark_merged_failed", cause).pipe(
        Effect.annotateLogs({ repo: scope.repo, pull: member.number }),
      ),
    ),
  );

export const markMerged = ({ scope, batch }: Landing): Effect.Effect<void> =>
  Effect.forEach(batch.members, (member) => markOne({ scope, member }), {
    concurrency: 1,
    discard: true,
  });
