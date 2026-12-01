import { Array as Arr, Effect, Option, pipe } from "effect";

import { MIN_BATCH } from "#/features/land-queued-pulls/model/batch-pull.ts";
import type { Gateway, GitHubRequestFailed } from "#/features/land-queued-pulls/model/gateway.ts";
import { advance, finished, isLanded } from "#/features/land-queued-pulls/model/progress.ts";
import type {
  Again,
  Attempt,
  HeldAttempt,
  Outcome,
  Progress,
} from "#/features/land-queued-pulls/model/progress.ts";
import type { PullRequest } from "#/features/land-queued-pulls/model/pull-request.ts";

type Fresh = Readonly<{ status: "fresh"; pull: PullRequest }>;

type Screened = Fresh | HeldAttempt;

export type Split = Readonly<{ fresh: readonly PullRequest[]; held: readonly HeldAttempt[] }>;

export type Screening = Readonly<{ gateway: Gateway; pulls: readonly PullRequest[] }>;

export type Landing = Readonly<{ progress: Progress; split: Split; again: Again }>;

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

export const screenAll = ({ gateway, pulls }: Screening): Effect.Effect<Split> =>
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

const mergeEach = (
  gateway: Gateway,
  pulls: readonly PullRequest[],
): Effect.Effect<readonly Attempt[]> =>
  Effect.forEach(pulls, (pull) => mergeFresh(gateway, pull), { concurrency: 1 });

export const landEach = ({
  progress,
  split,
  again,
}: Landing): Effect.Effect<Outcome, GitHubRequestFailed> =>
  mergeEach(progress.gateway, split.fresh).pipe(
    Effect.flatMap((merged) => {
      const attempts = [...split.held, ...merged];
      if (!pipe(attempts, Arr.some(isLanded))) {
        return Effect.succeed(finished(progress));
      }
      return again(advance({ progress, attempts }));
    }),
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
