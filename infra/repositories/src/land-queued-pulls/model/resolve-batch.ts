import { Array as Arr, Clock, Effect, Match, Option, pipe } from "effect";

import { intact, verdictOf } from "#/land-queued-pulls/model/batch-pull.ts";
import type { Batch, Member } from "#/land-queued-pulls/model/batch-pull.ts";
import type { GitHubRequestFailed, Landed } from "#/land-queued-pulls/model/gateway.ts";
import { landFirst } from "#/land-queued-pulls/model/land-pulls.ts";
import { FIRST_ROUND, advance, finished } from "#/land-queued-pulls/model/progress.ts";
import type { Again, Outcome, Progress } from "#/land-queued-pulls/model/progress.ts";
import { readyToMerge } from "#/land-queued-pulls/model/pull-request.ts";
import type { PullRequest } from "#/land-queued-pulls/model/pull-request.ts";

/** @hime5 repositories.resolve-batch.resolving */
export type Resolving = Readonly<{
  progress: Progress;
  open: readonly PullRequest[];
  batch: Batch;
  again: Again;
}>;

const isMember = (batch: Batch, pull: PullRequest): boolean =>
  pipe(
    batch.members,
    Arr.some((member) => member.number === pull.number),
  );

const membersOf = ({ progress, open, batch }: Resolving): readonly PullRequest[] =>
  pipe(
    readyToMerge({ open, ordering: progress.context }),
    Arr.filter((pull) => isMember(batch, pull)),
  );

const landedOf =
  (open: readonly PullRequest[]) =>
  (member: Member): readonly Landed[] =>
    pipe(
      open,
      Arr.findFirst((pull) => pull.number === member.number),
      Option.map((pull): Landed => ({ pull, sha: member.squash })),
      Option.toArray,
    );

const landedBatch = ({ progress, open, batch }: Resolving): Progress => {
  const landed = pipe(batch.members, Arr.flatMap(landedOf(open)));
  const numbers = pipe(
    landed,
    Arr.map(({ pull }) => pull.number),
  );
  return {
    ...progress,
    round: progress.round + FIRST_ROUND,
    landed: [...progress.landed, ...landed],
    held: new Set([...progress.held, ...numbers]),
  };
};

const giveUp = (
  resolving: Resolving,
  reason: string,
): Effect.Effect<Outcome, GitHubRequestFailed> => {
  const { progress, batch, again } = resolving;
  const pulls = membersOf(resolving);
  return progress.gateway
    .abandon({ batch, reason })
    .pipe(
      Effect.andThen(
        landFirst({ progress, pulls, again }, `it was in a batch that did not pass: ${reason}`),
      ),
    );
};

const reopen = (
  resolving: Resolving,
  reason: string,
): Effect.Effect<Outcome, GitHubRequestFailed> => {
  const { progress, batch, again } = resolving;
  const next = advance({ progress, attempts: [] });
  return progress.gateway.abandon({ batch, reason }).pipe(Effect.andThen(again(next)));
};

const landTogether = (resolving: Resolving): Effect.Effect<Outcome, GitHubRequestFailed> =>
  resolving.progress.gateway.fastForward(resolving.batch).pipe(
    Effect.flatMap((moved) => {
      if (moved) {
        return resolving.again(landedBatch(resolving));
      }
      return reopen(resolving, "`main` moved while it was being tested");
    }),
  );

const judged = (resolving: Resolving, now: number): Effect.Effect<Outcome, GitHubRequestFailed> => {
  const { progress, batch } = resolving;
  const verdict = verdictOf({
    checks: batch.checks,
    required: progress.context.required,
    age: now - batch.createdAt,
  });
  return Match.value(verdict.status).pipe(
    Match.when("pending", () => Effect.succeed(finished(progress))),
    Match.when("failed", () => giveUp(resolving, verdict.reason)),
    Match.when("passed", () => landTogether(resolving)),
    Match.exhaustive,
  );
};

export const resolveBatch = (resolving: Resolving): Effect.Effect<Outcome, GitHubRequestFailed> =>
  Clock.currentTimeMillis.pipe(
    Effect.flatMap((now) => {
      const { batch, open, progress } = resolving;
      if (!intact({ batch, open, defaultBranch: progress.context.defaultBranch })) {
        return reopen(resolving, "a pull request in it changed");
      }
      return judged(resolving, now);
    }),
  );
