import { Array as Arr, Effect, Option, pipe } from "effect";

import { MIN_BATCH } from "#/land-queued-pulls/model/batch-pull.ts";
import type { Gateway, GitHubRequestFailed } from "#/land-queued-pulls/model/gateway.ts";
import { advance, finished, isLanded } from "#/land-queued-pulls/model/progress.ts";
import type {
  Again,
  Attempt,
  HeldAttempt,
  Outcome,
  Progress,
} from "#/land-queued-pulls/model/progress.ts";
import type { PullRequest } from "#/land-queued-pulls/model/pull-request.ts";

/** @hime5 repositories.land-pulls.fresh */
type Fresh = Readonly<{ status: "fresh"; pull: PullRequest }>;

/** @hime5 repositories.land-pulls.screened */
type Screened = Fresh | HeldAttempt;

/** @hime5 repositories.land-pulls.split */
export type Split = Readonly<{ fresh: readonly PullRequest[]; held: readonly HeldAttempt[] }>;

/** @hime5 repositories.land-pulls.screening */
export type Screening = Readonly<{ gateway: Gateway; pulls: readonly PullRequest[] }>;

/** @hime5 repositories.land-pulls.landing */
export type Landing = Readonly<{ progress: Progress; split: Split; again: Again }>;

/** @hime5 repositories.land-pulls.batching */
export type Batching = Readonly<{
  progress: Progress;
  pulls: readonly PullRequest[];
  again: Again;
}>;

const attempt = (pull: PullRequest, merged: Option.Option<string>): Attempt =>
  Option.match(merged, {
    onNone: (): Attempt => ({ status: "held", number: pull.number }),
    onSome: (sha): Attempt => ({ status: "landed", landed: { pull, sha } }),
  });

const screen = (gateway: Gateway, pull: PullRequest): Effect.Effect<Screened> =>
  gateway.staleness(pull).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeed<Screened>({ status: "fresh", pull }),
        onSome: (reason) =>
          gateway
            .updateBranch({ pull, reason })
            .pipe(Effect.as<Screened>({ status: "held", number: pull.number })),
      }),
    ),
  );

const isFresh = (found: Screened): found is Fresh => found.status === "fresh";

const isScreenedHeld = (found: Screened): found is HeldAttempt => found.status === "held";

const pullsOf = (screened: readonly Screened[]): readonly PullRequest[] =>
  pipe(
    screened,
    Arr.filter(isFresh),
    Arr.map(({ pull }) => pull),
  );

const screenAll = ({ gateway, pulls }: Screening): Effect.Effect<Split> =>
  Effect.forEach(pulls, (pull) => screen(gateway, pull), { concurrency: 1 }).pipe(
    Effect.map((screened) => ({
      fresh: pullsOf(screened),
      held: pipe(screened, Arr.filter(isScreenedHeld)),
    })),
  );

const mergeFresh = (gateway: Gateway, pull: PullRequest): Effect.Effect<Attempt> =>
  screen(gateway, pull).pipe(
    Effect.flatMap((found) => {
      if (!isFresh(found)) {
        return Effect.succeed<Attempt>(found);
      }
      return gateway.merge(pull).pipe(Effect.map((merged) => attempt(pull, merged)));
    }),
  );

const retested = (
  { gateway, pulls }: Screening,
  reason: string,
): Effect.Effect<readonly Attempt[]> =>
  Effect.forEach(
    pulls,
    (pull) =>
      gateway
        .updateBranch({ pull, reason })
        .pipe(Effect.as<Attempt>({ status: "held", number: pull.number })),
    { concurrency: 1 },
  );

const mergeFirst = (
  { gateway, pulls }: Screening,
  reason: string,
): Effect.Effect<readonly Attempt[]> =>
  Arr.match(pulls, {
    onEmpty: () => Effect.succeed<readonly Attempt[]>([]),
    onNonEmpty: ([first, ...rest]) =>
      mergeFresh(gateway, first).pipe(
        Effect.flatMap((tried) => {
          const others = { gateway, pulls: rest };
          if (isLanded(tried)) {
            return retested(others, reason).pipe(Effect.map(Arr.prepend(tried)));
          }
          return mergeFirst(others, reason).pipe(Effect.map(Arr.prepend(tried)));
        }),
      ),
  });

const mergeEach = (
  gateway: Gateway,
  pulls: readonly PullRequest[],
): Effect.Effect<readonly Attempt[]> =>
  Effect.forEach(pulls, (pull) => mergeFresh(gateway, pull), { concurrency: 1 });

const afterAttempts = (
  { progress, again }: Pick<Batching, "progress" | "again">,
  attempts: readonly Attempt[],
): Effect.Effect<Outcome, GitHubRequestFailed> => {
  if (!pipe(attempts, Arr.some(isLanded))) {
    return Effect.succeed(finished(progress));
  }
  return again(advance({ progress, attempts }));
};

const landEach = ({
  progress,
  split,
  again,
}: Landing): Effect.Effect<Outcome, GitHubRequestFailed> =>
  mergeEach(progress.gateway, split.fresh).pipe(
    Effect.flatMap((merged) => afterAttempts({ progress, again }, [...split.held, ...merged])),
  );

export const landFirst = (
  { progress, pulls, again }: Batching,
  reason: string,
): Effect.Effect<Outcome, GitHubRequestFailed> =>
  mergeFirst({ gateway: progress.gateway, pulls }, reason).pipe(
    Effect.flatMap((attempts) => afterAttempts({ progress, again }, attempts)),
  );

const openOrEach = (landing: Landing): Effect.Effect<Outcome, GitHubRequestFailed> =>
  landing.progress.gateway.openBatch(landing.split.fresh).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => landEach(landing),
        onSome: () => Effect.succeed(finished(landing.progress)),
      }),
    ),
  );

export const landBatch = ({
  progress,
  pulls,
  again,
}: Batching): Effect.Effect<Outcome, GitHubRequestFailed> =>
  screenAll({ gateway: progress.gateway, pulls }).pipe(
    Effect.flatMap((split) => {
      if (split.fresh.length < MIN_BATCH) {
        return landEach({ progress, split, again });
      }
      return openOrEach({ progress, split, again });
    }),
  );
