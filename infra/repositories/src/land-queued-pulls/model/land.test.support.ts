import { Array as Arr, Effect, Option, Ref, pipe } from "effect";
import { TestClock } from "effect/testing";

import type { Batch } from "./batch-pull.ts";
import type { Gateway, GitHubRequestFailed } from "./gateway.ts";
import { land } from "./land.ts";
import type { Outcome } from "./progress.ts";
import { MAIN, pull } from "./pull-request.test.support.ts";
import type { PullRequest } from "./pull-request.ts";

/** @hime5 repositories.land.test.support.start */
export const START = Date.parse("2026-11-27T00:10:00Z");

/** @hime5 repositories.land.test.support.passed */
export const PASSED = [{ name: "up-to-date", result: "SUCCESS", at: "2026-11-27T00:10:00Z" }];

/** @hime5 repositories.land.test.support.required */
export const REQUIRED: ReadonlySet<string> = new Set(["up-to-date"]);

/** @hime5 repositories.land.test.support.context */
const CONTEXT = { defaultBranch: MAIN, redMain: false, required: REQUIRED };

export const ready = (number: number): PullRequest => ({ ...pull(number), checks: PASSED });

/** @hime5 repositories.land.test.support.numbers */
export type Numbers = Ref.Ref<readonly number[]>;

/** @hime5 repositories.land.test.support.calls */
export type Calls = Readonly<{
  abandoned: Ref.Ref<readonly string[]>;
  disabled: Numbers;
  forwarded: Numbers;
  merged: Numbers;
  opened: Ref.Ref<readonly (readonly number[])[]>;
  retargeted: Numbers;
  reported: Numbers;
  updated: Numbers;
}>;

/** @hime5 repositories.land.test.support.reasons */
export type Reasons = ReadonlyMap<number, string>;

const remember = (calls: Numbers, number: number): Effect.Effect<void> =>
  Ref.update(calls, Arr.append(number));

const retargeted = (entry: PullRequest, number: number): PullRequest => {
  if (entry.number === number) {
    return { ...entry, base: MAIN, checks: PASSED, state: "CLEAN" };
  }
  return entry;
};

/** @hime5 repositories.land.test.support.fresh */
const fresh: Effect.Effect<Calls> = Effect.all(
  {
    abandoned: Ref.make<readonly string[]>([]),
    disabled: Ref.make<readonly number[]>([]),
    forwarded: Ref.make<readonly number[]>([]),
    opened: Ref.make<readonly (readonly number[])[]>([]),
    merged: Ref.make<readonly number[]>([]),
    retargeted: Ref.make<readonly number[]>([]),
    reported: Ref.make<readonly number[]>([]),
    updated: Ref.make<readonly number[]>([]),
  },
  { concurrency: 1 },
);

const branchOf = (number: number): string => `branch-${String(number)}`;

const shaOf = (number: number): string => `sha-${String(number)}`;

const hasBranch = ({
  merged,
  branch,
}: Readonly<{ merged: readonly number[]; branch: string }>): boolean =>
  pipe(
    merged,
    Arr.some((number) => branchOf(number) === branch),
  );

/** @hime5 repositories.land.test.support.open */
type Open = Ref.Ref<readonly PullRequest[]>;

const drop = (open: Open, number: number): Effect.Effect<void> =>
  Ref.update(open, (entries) =>
    pipe(
      entries,
      Arr.filter((entry) => entry.number !== number),
    ),
  );

const retargetOpen = (open: Open, number: number): Effect.Effect<void> =>
  Ref.update(open, (entries) =>
    pipe(
      entries,
      Arr.map((entry) => retargeted(entry, number)),
    ),
  );

const landedSha = (number: number): Effect.Effect<Option.Option<string>> =>
  Effect.succeedSome(shaOf(number));

/** @hime5 repositories.land.test.support.options */
export type Options = Readonly<{
  stale: Reasons;
  staleOnceMerged: Reasons;
  inFlight: Option.Option<Batch>;
  openable: boolean;
  forwardable: boolean;
}>;

/** @hime5 repositories.land.test.support.no-batch */
const NO_BATCH = Option.none<Batch>();

/** @hime5 repositories.land.test.support.defaults */
const DEFAULTS: Options = {
  stale: new Map(),
  staleOnceMerged: new Map(),
  inFlight: Option.none(),
  openable: true,
  forwardable: true,
};

/** @hime5 repositories.land.test.support.batch-number */
export const BATCH_NUMBER = 99;

/** @hime5 repositories.land.test.support.built */
export type Built = Readonly<{ members: readonly PullRequest[]; checks: Batch["checks"] }>;

export const batchOf = ({ members, checks }: Built): Batch => ({
  number: BATCH_NUMBER,
  tip: "tip",
  createdAt: START,
  members: pipe(
    members,
    Arr.map((member) => ({
      number: member.number,
      branch: member.branch,
      head: member.head,
      squash: `squash-${String(member.number)}`,
    })),
  ),
  checks,
});

const numbersOf = (pulls: readonly PullRequest[]): readonly number[] =>
  pipe(
    pulls,
    Arr.map((entry) => entry.number),
  );

const stalenessOf =
  (options: Options, merged: Numbers) =>
  (target: PullRequest): Effect.Effect<Option.Option<string>> =>
    Ref.get(merged).pipe(
      Effect.map((landed) => {
        const now = options.stale.get(target.number);
        if (Arr.isReadonlyArrayNonEmpty(landed)) {
          return Option.fromNullishOr(now ?? options.staleOnceMerged.get(target.number));
        }
        return Option.fromNullishOr(now);
      }),
    );

const fake = (
  initial: readonly PullRequest[],
  options: Options,
): Effect.Effect<Readonly<{ gateway: Gateway; calls: Calls }>> =>
  Effect.gen(function* fakeGateway() {
    const open = yield* Ref.make(initial);
    const batch = yield* Ref.make(options.inFlight);
    const calls = yield* fresh;
    const gateway: Gateway = {
      listOpen: Ref.get(open),
      wasMerged: (branch) =>
        Ref.get(calls.merged).pipe(Effect.map((merged) => hasBranch({ merged, branch }))),
      retarget: (target) =>
        remember(calls.retargeted, target.number).pipe(
          Effect.andThen(retargetOpen(open, target.number)),
        ),
      report: (found) => remember(calls.reported, found.pull.number),
      disableAutoMerge: (target) => remember(calls.disabled, target.number),
      staleness: stalenessOf(options, calls.merged),
      updateBranch: (found) => remember(calls.updated, found.pull.number),
      merge: (target) =>
        remember(calls.merged, target.number).pipe(
          Effect.andThen(drop(open, target.number)),
          Effect.andThen(landedSha(target.number)),
        ),
      inFlight: Ref.get(batch),
      openBatch: (pulls) => {
        if (!options.openable) {
          return Effect.succeedNone;
        }
        const opened = batchOf({ members: pulls, checks: [] });
        const held = Option.some(opened);
        return Ref.update(calls.opened, Arr.append(numbersOf(pulls))).pipe(
          Effect.andThen(Ref.set(batch, held)),
          Effect.as(held),
        );
      },
      fastForward: (found) =>
        Ref.update(calls.forwarded, Arr.append(found.number)).pipe(
          Effect.andThen(Ref.set(batch, NO_BATCH)),
          Effect.as(options.forwardable),
        ),
      abandon: ({ reason }) =>
        Ref.update(calls.abandoned, Arr.append(reason)).pipe(
          Effect.andThen(Ref.set(batch, NO_BATCH)),
        ),
    };
    return { gateway, calls };
  });

/** @hime5 repositories.land.test.support.run */
export type Run = Readonly<{ outcome: Outcome; calls: Calls }>;

/** @hime5 repositories.land.test.support.clock */
const clock = TestClock.layer();

/** @hime5 repositories.land.test.support.setup */
export type Setup = Partial<Options> & Readonly<{ pulls: readonly PullRequest[] }>;

export const scenario = ({ pulls, ...options }: Setup): Effect.Effect<Run, GitHubRequestFailed> =>
  Effect.gen(function* runLand() {
    yield* TestClock.setTime(START);
    const { gateway, calls } = yield* fake(pulls, { ...DEFAULTS, ...options });
    const outcome = yield* land({ gateway, context: CONTEXT });
    return { outcome, calls };
  });

export const check = (effect: Effect.Effect<void, GitHubRequestFailed>): Promise<void> =>
  effect.pipe(Effect.provide(clock), Effect.runPromise);

export const landedNumbers = (outcome: Outcome): readonly number[] =>
  pipe(
    outcome.landed,
    Arr.map(({ pull: landed }) => landed.number),
  );

export const shas = (outcome: Outcome): readonly string[] =>
  pipe(
    outcome.landed,
    Arr.map(({ sha }) => sha),
  );
