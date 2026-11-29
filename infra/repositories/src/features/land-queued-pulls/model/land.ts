import { Array as Arr, Clock, Effect, Match, Option, pipe } from "effect";

import { planBatch } from "#/features/land-queued-pulls/model/batch.ts";
import { orphaned } from "#/features/land-queued-pulls/model/pull-request.ts";
import type { PullRequest } from "#/features/land-queued-pulls/model/pull-request.ts";
import { problemOf } from "#/features/land-queued-pulls/model/pull-rules.ts";

export type Found = Readonly<{ pull: PullRequest; reason: string }>;

export type Gateway = Readonly<{
  listOpen: Effect.Effect<readonly PullRequest[]>;
  wasMerged: (branch: string) => Effect.Effect<boolean>;
  retarget: (pull: PullRequest) => Effect.Effect<void>;
  report: (found: Found) => Effect.Effect<void>;
  staleness: (pull: PullRequest) => Effect.Effect<Option.Option<string>>;
  updateBranch: (found: Found) => Effect.Effect<void>;
  merge: (pull: PullRequest) => Effect.Effect<Option.Option<string>>;
}>;

export type Context = Readonly<{ defaultBranch: string; redMain: boolean }>;

export type Landed = Readonly<{ pull: PullRequest; sha: string }>;

export type Outcome = Readonly<{ landed: readonly Landed[]; waitUntil: Option.Option<number> }>;

export type Land = Readonly<{ gateway: Gateway; context: Context }>;

type Progress = Land &
  Readonly<{ round: number; landed: readonly Landed[]; held: ReadonlySet<number> }>;

type LandedAttempt = Readonly<{ status: "landed"; landed: Landed }>;

type HeldAttempt = Readonly<{ status: "held"; number: number }>;

type Attempt = LandedAttempt | HeldAttempt;

type Round = Readonly<{ progress: Progress; open: readonly PullRequest[] }>;

const MAX_ROUNDS = 10;
const FIRST_ROUND = 1;
const NONE = 0;

const retargetOrphans = ({ progress, open }: Round): Effect.Effect<number> =>
  Effect.gen(function* retargetAll() {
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

const attempt = (pull: PullRequest, merged: Option.Option<string>): Attempt =>
  Option.match(merged, {
    onNone: (): Attempt => ({ status: "held", number: pull.number }),
    onSome: (sha): Attempt => ({ status: "landed", landed: { pull, sha } }),
  });

const mergeFresh = (gateway: Gateway, pull: PullRequest): Effect.Effect<Attempt> =>
  gateway.staleness(pull).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => gateway.merge(pull).pipe(Effect.map((merged) => attempt(pull, merged))),
        onSome: (reason) =>
          gateway
            .updateBranch({ pull, reason })
            .pipe(Effect.as<Attempt>({ status: "held", number: pull.number })),
      }),
    ),
  );

const isLanded = (found: Attempt): found is LandedAttempt => found.status === "landed";

const isHeld = (found: Attempt): found is HeldAttempt => found.status === "held";

const mergeAll = (
  gateway: Gateway,
  pulls: readonly PullRequest[],
): Effect.Effect<readonly Attempt[]> =>
  Effect.forEach(pulls, (pull) => mergeFresh(gateway, pull), { concurrency: 1 });

const finished = (progress: Progress): Outcome => ({
  landed: progress.landed,
  waitUntil: Option.none(),
});

const advance = (progress: Progress, attempts: readonly Attempt[]): Progress => ({
  ...progress,
  round: progress.round + FIRST_ROUND,
  landed: [
    ...progress.landed,
    ...pipe(
      attempts,
      Arr.filter(isLanded),
      Arr.map(({ landed }) => landed),
    ),
  ],
  held: new Set([
    ...progress.held,
    ...pipe(
      attempts,
      Arr.filter(isHeld),
      Arr.map(({ number }) => number),
    ),
  ]),
});

const withHeld = (
  open: readonly PullRequest[],
  held: ReadonlySet<number>,
): readonly PullRequest[] =>
  pipe(
    open,
    Arr.map((pull) => {
      if (held.has(pull.number)) {
        return { ...pull, state: "BLOCKED", checks: [] };
      }
      return pull;
    }),
  );

type Again = (progress: Progress) => Effect.Effect<Outcome>;

const landBatch = (
  progress: Progress,
  pulls: readonly PullRequest[],
  again: Again,
): Effect.Effect<Outcome> =>
  mergeAll(progress.gateway, pulls).pipe(
    Effect.flatMap((attempts) => {
      if (!pipe(attempts, Arr.some(isLanded))) {
        return Effect.succeed(finished(progress));
      }
      return again(advance(progress, attempts));
    }),
  );

const planned = ({ progress, open }: Round, again: Again): Effect.Effect<Outcome> =>
  Clock.currentTimeMillis.pipe(
    Effect.map((now) => planBatch({ open, ordering: progress.context, now })),
    Effect.flatMap((plan) =>
      Match.value(plan).pipe(
        Match.when({ status: "idle" }, () => Effect.succeed(finished(progress))),
        Match.when({ status: "wait" }, ({ until }) =>
          Effect.succeed({ ...finished(progress), waitUntil: Option.some(until) }),
        ),
        Match.when({ status: "land" }, ({ pulls }) => landBatch(progress, pulls, again)),
        Match.exhaustive,
      ),
    ),
  );

const settle = (progress: Progress): Effect.Effect<Outcome> =>
  Effect.gen(function* settleRound() {
    if (progress.round > MAX_ROUNDS) {
      return finished(progress);
    }
    const listed = yield* progress.gateway.listOpen;
    const open = withHeld(listed, progress.held);
    yield* reportProblems({ progress, open });
    const retargeted = yield* retargetOrphans({ progress, open });
    if (retargeted > NONE) {
      return yield* settle(advance(progress, []));
    }
    return yield* planned({ progress, open }, settle);
  });

export const land = (input: Land): Effect.Effect<Outcome> =>
  settle({ ...input, round: FIRST_ROUND, landed: [], held: new Set() });
