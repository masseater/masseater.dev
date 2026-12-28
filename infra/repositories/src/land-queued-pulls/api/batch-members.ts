import { Array as Arr, Duration, Effect, Option, Schedule, String as Str, pipe } from "effect";

import { OWNER } from "#/credential/index.ts";
import { BATCH_BRANCH, squashBody } from "#/land-queued-pulls/model/index.ts";
import type {
  Batch,
  Member,
  GitHubRequestFailed,
  PullRequest,
} from "#/land-queued-pulls/model/index.ts";

import { commitMessages } from "./pull-actions.ts";
import { github, warn } from "./scope.ts";
import type { Scope } from "./scope.ts";
import { stalenessAgainst } from "./staleness.ts";

/** @hime5 repositories.batch-members.single */
const SINGLE = 1;

/** @hime5 repositories.batch-members.look-pace */
const LOOK_PACE = Duration.fromInputUnsafe("250 millis");

/** @hime5 repositories.batch-members.looks */
const LOOKS = 10;

/** @hime5 repositories.batch-members.batch-ref */
export const BATCH_REF = `heads/${BATCH_BRANCH}`;

/** @hime5 repositories.batch-members.pulled */
type Pulled = Readonly<{ scope: Scope; pull: PullRequest }>;

/** @hime5 repositories.batch-members.opening */
export type Opening = Readonly<{ scope: Scope; pulls: readonly PullRequest[] }>;

/** @hime5 repositories.batch-members.landing */
export type Landing = Readonly<{ scope: Scope; batch: Batch }>;

const messageOf = (pull: PullRequest, messages: readonly string[]): string =>
  pipe(
    [`${pull.title} (#${String(pull.number)})`, squashBody(messages)],
    Arr.filter(Str.isNonEmpty),
    Arr.join("\n\n"),
  );

const squashed = ({ scope, pull }: Pulled): Effect.Effect<Member, GitHubRequestFailed> =>
  Effect.gen(function* squashOnto() {
    const messages = yield* commitMessages({ scope, pull });
    const message = messageOf(pull, messages);
    const joined = yield* github(() =>
      scope.client.rest.repos.merge({
        owner: OWNER,
        repo: scope.repo,
        base: BATCH_BRANCH,
        head: pull.head,
        commit_message: message,
      }),
    );
    const commit = yield* github(() =>
      scope.client.rest.git.createCommit({
        owner: OWNER,
        repo: scope.repo,
        tree: joined.data.commit.tree.sha,
        parents: pipe(
          joined.data.parents,
          Arr.take(SINGLE),
          Arr.map(({ sha }) => sha),
        ),
        message,
      }),
    );
    yield* github(() =>
      scope.client.rest.git.updateRef({
        owner: OWNER,
        repo: scope.repo,
        ref: BATCH_REF,
        sha: commit.data.sha,
        force: true,
      }),
    );
    return {
      number: pull.number,
      branch: pull.branch,
      head: pull.head,
      squash: commit.data.sha,
    };
  });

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

/** @hime5 repositories.batch-members.joined */
type Joined = Readonly<{ scope: Scope; member: Member }>;

/** @hime5 repositories.batch-members.moving */
type Moving = Joined & Readonly<{ from: string; to: string }>;

const moveHead = ({
  scope,
  member,
  from,
  to,
}: Moving): Effect.Effect<boolean, GitHubRequestFailed> => {
  const head = { owner: OWNER, repo: scope.repo, ref: `heads/${member.branch}` };
  return github(() => scope.client.rest.git.getRef(head)).pipe(
    Effect.flatMap(({ data }) => {
      if (data.object.sha !== from) {
        return Effect.succeed(false);
      }
      return github(() => scope.client.rest.git.updateRef({ ...head, sha: to, force: true })).pipe(
        Effect.as(true),
      );
    }),
  );
};

const untilShown = ({ scope, member }: Joined): Effect.Effect<void, GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.pulls.get({ owner: OWNER, repo: scope.repo, pull_number: member.number }),
  ).pipe(
    Effect.repeat({
      until: ({ data }) => data.head.sha === member.squash,
      schedule: Schedule.spaced(LOOK_PACE),
      times: LOOKS,
    }),
    Effect.asVoid,
  );

const eachMember = (
  { scope, batch }: Landing,
  move: (joined: Joined) => Effect.Effect<void, GitHubRequestFailed>,
): Effect.Effect<void> =>
  Effect.forEach(
    batch.members,
    (member) =>
      move({ scope, member }).pipe(
        Effect.catchCause((cause) =>
          Effect.logWarning("queue.move_head_failed", cause).pipe(
            Effect.annotateLogs({ repo: scope.repo, pull: member.number }),
          ),
        ),
      ),
    { concurrency: 1, discard: true },
  );

export const headsToSquashes = (landing: Landing): Effect.Effect<void> =>
  eachMember(landing, ({ scope, member }) =>
    moveHead({ scope, member, from: member.head, to: member.squash }).pipe(
      Effect.flatMap((moved) => {
        if (moved) {
          return untilShown({ scope, member });
        }
        return Effect.void;
      }),
    ),
  );

export const headsBack = (landing: Landing): Effect.Effect<void> =>
  eachMember(landing, ({ scope, member }) =>
    moveHead({ scope, member, from: member.squash, to: member.head }).pipe(Effect.asVoid),
  );
