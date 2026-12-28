import { Array as Arr, Effect, Option, pipe } from "effect";

import { OWNER } from "#/credential/index.ts";
import {
  BATCH_BRANCH,
  MIN_BATCH,
  bodyOf,
  membersIn,
  titleOf,
} from "#/land-queued-pulls/model/index.ts";
import type {
  Batch,
  Member,
  GitHubRequestFailed,
  PullRequest,
} from "#/land-queued-pulls/model/index.ts";

import { BATCH_REF, gather, headsBack, headsToSquashes } from "./batch-members.ts";
import type { Landing, Opening } from "./batch-members.ts";
import { checksOf } from "./open-pulls.ts";
import { github, info, warn } from "./scope.ts";
import type { Scope } from "./scope.ts";

/** @hime5 repositories.batch-pull.single */
const SINGLE = 1;

/** @hime5 repositories.api.batch-pull.in-flight */
export type InFlight = Readonly<{ scope: Scope; required: ReadonlySet<string> }>;

/** @hime5 repositories.api.batch-pull.publishing */
type Publishing = Opening & Readonly<{ members: readonly Member[] }>;

/** @hime5 repositories.api.batch-pull.dropping */
export type Dropping = Landing & Readonly<{ reason: string }>;

const dropBranch = ({ client, repo }: Scope): Effect.Effect<void> =>
  github(() => client.rest.git.deleteRef({ owner: OWNER, repo, ref: BATCH_REF })).pipe(
    Effect.asVoid,
    Effect.ignore,
  );

export const inFlight = ({
  scope,
  required,
}: InFlight): Effect.Effect<Option.Option<Batch>, GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.pulls.list({
      owner: OWNER,
      repo: scope.repo,
      state: "open",
      head: `${OWNER}:${BATCH_BRANCH}`,
      per_page: SINGLE,
    }),
  ).pipe(
    Effect.flatMap(({ data }) =>
      Option.match(Arr.head(data), {
        onNone: () => Effect.succeedNone,
        onSome: (found) =>
          checksOf({ scope, head: found.head.sha, required }).pipe(
            Effect.map((checks) =>
              Option.some<Batch>({
                number: found.number,
                tip: found.head.sha,
                createdAt: Date.parse(found.created_at),
                members: membersIn(found.body ?? ""),
                checks,
              }),
            ),
          ),
      }),
    ),
  );

const included = (members: readonly Member[], pull: PullRequest): boolean =>
  pipe(
    members,
    Arr.some((member) => member.number === pull.number),
  );

const titled = (pulls: readonly PullRequest[], members: readonly Member[]): string =>
  titleOf(
    pipe(
      pulls,
      Arr.filter((pull) => included(members, pull)),
    ),
  );

const publish = ({
  scope,
  members,
  pulls,
}: Publishing): Effect.Effect<Batch, GitHubRequestFailed> =>
  bodyOf(members).pipe(
    Effect.flatMap((body) =>
      github(() =>
        scope.client.rest.pulls.create({
          owner: OWNER,
          repo: scope.repo,
          head: BATCH_BRANCH,
          base: scope.defaultBranch,
          title: titled(pulls, members),
          body,
        }),
      ),
    ),
    Effect.map(({ data }): Batch => ({
      number: data.number,
      tip: data.head.sha,
      createdAt: Date.parse(data.created_at),
      members,
      checks: [],
    })),
    Effect.tap((batch) =>
      info({
        event: "queue.batch_opened",
        fields: { repo: scope.repo, batch: batch.number, size: batch.members.length },
      }),
    ),
  );

const built = ({
  scope,
  pulls,
}: Opening): Effect.Effect<Option.Option<Batch>, GitHubRequestFailed> =>
  gather({ scope, pulls }).pipe(
    Effect.flatMap((members) => {
      if (members.length < MIN_BATCH) {
        return dropBranch(scope).pipe(Effect.as(Option.none<Batch>()));
      }
      return publish({ scope, members, pulls }).pipe(Effect.asSome);
    }),
  );

export const openBatch = ({ scope, pulls }: Opening): Effect.Effect<Option.Option<Batch>> =>
  dropBranch(scope).pipe(
    Effect.andThen(
      github(() =>
        scope.client.rest.repos.getBranch({
          owner: OWNER,
          repo: scope.repo,
          branch: scope.defaultBranch,
        }),
      ),
    ),
    Effect.flatMap(({ data }) =>
      github(() =>
        scope.client.rest.git.createRef({
          owner: OWNER,
          repo: scope.repo,
          ref: `refs/${BATCH_REF}`,
          sha: data.commit.sha,
        }),
      ),
    ),
    Effect.andThen(built({ scope, pulls })),
    Effect.catchCause((cause) =>
      Effect.logWarning("queue.batch_failed", cause).pipe(
        Effect.annotateLogs({ repo: scope.repo }),
        Effect.andThen(dropBranch(scope)),
        Effect.as(Option.none<Batch>()),
      ),
    ),
  );

export const fastForward = ({ scope, batch }: Landing): Effect.Effect<boolean> =>
  headsToSquashes({ scope, batch }).pipe(
    Effect.andThen(
      github(() =>
        scope.client.rest.git.updateRef({
          owner: OWNER,
          repo: scope.repo,
          ref: `heads/${scope.defaultBranch}`,
          sha: batch.tip,
          force: false,
        }),
      ),
    ),
    Effect.andThen(
      info({
        event: "queue.batch_landed",
        fields: { repo: scope.repo, batch: batch.number, size: batch.members.length },
      }),
    ),
    Effect.andThen(dropBranch(scope)),
    Effect.as(true),
    Effect.catchCause((cause) =>
      Effect.logWarning("queue.fast_forward_failed", cause).pipe(
        Effect.annotateLogs({ repo: scope.repo, batch: batch.number }),
        Effect.andThen(headsBack({ scope, batch })),
        Effect.as(false),
      ),
    ),
  );

export const abandon = ({ scope, batch, reason }: Dropping): Effect.Effect<void> =>
  headsBack({ scope, batch }).pipe(
    Effect.andThen(
      github(() =>
        scope.client.rest.issues.createComment({
          owner: OWNER,
          repo: scope.repo,
          issue_number: batch.number,
          body: `The merge queue gave up on this batch because ${reason}. Its pull requests go back to the queue.`,
        }),
      ),
    ),
    Effect.andThen(
      github(() =>
        scope.client.rest.pulls.update({
          owner: OWNER,
          repo: scope.repo,
          pull_number: batch.number,
          state: "closed",
        }),
      ),
    ),
    Effect.andThen(dropBranch(scope)),
    Effect.andThen(
      warn({
        event: "queue.batch_abandoned",
        fields: { repo: scope.repo, batch: batch.number, reason },
      }),
    ),
    Effect.catchCause((cause) => Effect.logWarning("queue.abandon_failed", cause)),
  );
