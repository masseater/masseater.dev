import { Array as Arr, Clock, Effect, Match, Option, pipe } from "effect";

import { lacksRequiredChecks, planBatch } from "./batch.ts";
import type { GitHubRequestFailed } from "./gateway.ts";
import { landBatch } from "./land-pulls.ts";
import { FIRST_ROUND, advance, finished, withHeld } from "./progress.ts";
import type { Again, Land, Outcome, Progress } from "./progress.ts";
import { orphaned } from "./pull-request.ts";
import type { PullRequest } from "./pull-request.ts";
import { hasUnwantedAutoMerge, problemOf } from "./pull-rules.ts";
import { resolveBatch } from "./resolve-batch.ts";

/** @hime5 repositories.land.round */
type Round = Readonly<{ progress: Progress; open: readonly PullRequest[] }>;

/** @hime5 repositories.land.max-rounds */
const MAX_ROUNDS = 10;

/** @hime5 repositories.land.no-retargets */
const NO_RETARGETS = 0;

/** @hime5 repositories.land.unchecked */
const UNCHECKED =
  "no required check ran on its head, so the checks that the default branch requires now never reported";

const retargetOrphans = Effect.fn(function* retargetOrphans({
  progress,
  open,
}: Round): Effect.fn.Return<number, GitHubRequestFailed> {
  const { gateway, context } = progress;
  const stranded = orphaned({ open, defaultBranch: context.defaultBranch });
  const merged = yield* Effect.filter(stranded, (pull) => gateway.wasMerged(pull.base), {
    concurrency: 1,
  });
  yield* Effect.forEach(merged, (pull) => gateway.retarget(pull), {
    concurrency: 1,
    discard: true,
  });
  return merged.length;
});

const reportProblems = ({ progress, open }: Round): Effect.Effect<void> => {
  if (progress.round > FIRST_ROUND) {
    return Effect.void;
  }
  return Effect.forEach(
    open,
    (pull) =>
      Option.match(problemOf({ pull, defaultBranch: progress.context.defaultBranch }), {
        onNone: () => Effect.void,
        onSome: (reason) => progress.gateway.report({ pull, reason }),
      }),
    { concurrency: 1, discard: true },
  );
};

const disableAutoMerges = ({ progress, open }: Round): Effect.Effect<void> => {
  if (progress.round > FIRST_ROUND) {
    return Effect.void;
  }
  return Effect.forEach(
    pipe(open, Arr.filter(hasUnwantedAutoMerge)),
    (pull) => progress.gateway.disableAutoMerge(pull),
    { concurrency: 1, discard: true },
  );
};

const refreshUnchecked = ({ progress, open }: Round): Effect.Effect<void> => {
  if (progress.round > FIRST_ROUND) {
    return Effect.void;
  }
  const { defaultBranch } = progress.context;
  return Clock.currentTimeMillis.pipe(
    Effect.flatMap((now) =>
      Effect.forEach(
        pipe(
          open,
          Arr.filter((pull) => lacksRequiredChecks({ pull, defaultBranch, now })),
        ),
        (pull) => progress.gateway.updateBranch({ pull, reason: UNCHECKED }),
        { concurrency: 1, discard: true },
      ),
    ),
  );
};

const tend = (round: Round): Effect.Effect<void> =>
  reportProblems(round).pipe(
    Effect.andThen(disableAutoMerges(round)),
    Effect.andThen(refreshUnchecked(round)),
  );

const planned = (
  { progress, open }: Round,
  again: Again,
): Effect.Effect<Outcome, GitHubRequestFailed> =>
  Clock.currentTimeMillis.pipe(
    Effect.map((now) => planBatch({ open, ordering: progress.context, now })),
    Effect.flatMap((plan) =>
      Match.value(plan).pipe(
        Match.when({ status: "idle" }, () => Effect.succeed(finished(progress))),
        Match.when({ status: "wait" }, ({ until }) =>
          Effect.succeed({ ...finished(progress), waitUntil: Option.some(until) }),
        ),
        Match.when({ status: "land" }, ({ pulls }) => landBatch({ progress, pulls, again })),
        Match.exhaustive,
      ),
    ),
  );

const settle = Effect.fn(function* settleRound(
  progress: Progress,
): Effect.fn.Return<Outcome, GitHubRequestFailed> {
  if (progress.round > MAX_ROUNDS) {
    return finished(progress);
  }
  const listed = yield* progress.gateway.listOpen;
  const open = withHeld({ open: listed, held: progress.held });
  yield* tend({ progress, open });
  const retargeted = yield* retargetOrphans({ progress, open });
  if (retargeted > NO_RETARGETS) {
    return yield* settle(advance({ progress, attempts: [] }));
  }
  const batch = yield* progress.gateway.inFlight;
  return yield* Option.match(batch, {
    onNone: () => planned({ progress, open }, settle),
    onSome: (found) => resolveBatch({ progress, open, batch: found, again: settle }),
  });
});

export const land = (input: Land): Effect.Effect<Outcome, GitHubRequestFailed> =>
  settle({ ...input, round: FIRST_ROUND, landed: [], held: new Set() });
