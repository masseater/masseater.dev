import { Effect, Option, Ref, pipe, Array as Arr } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";

import type { Batch } from "./batch-pull.ts";
import { SETTLE } from "./batch.ts";
import type { GitHubRequestFailed, Gateway } from "./gateway.ts";
import { land } from "./land.ts";
import type { Outcome } from "./progress.ts";
import type { PullRequest } from "./pull-request.ts";

/** @hime5 repositories.land.test.main */
const MAIN = "main";

const pull = (number: number): PullRequest => ({
  number,
  title: `change ${String(number)}`,
  draft: false,
  branch: `branch-${String(number)}`,
  head: `head-${String(number)}`,
  base: MAIN,
  createdAt: `2026-11-27T00:00:0${String(number)}Z`,
  updatedAt: `2026-11-27T00:00:0${String(number)}Z`,
  state: "CLEAN",
  bot: false,
  autoMerge: false,
  nodeId: `node-${String(number)}`,
  commits: [`head-${String(number)}`],
  checks: [],
});

/** @hime5 repositories.land.test.start */
const START = Date.parse("2026-11-27T00:10:00Z");

/** @hime5 repositories.land.test.clock */
const clock = TestClock.layer();

const check = (effect: Effect.Effect<void, GitHubRequestFailed>): Promise<void> =>
  effect.pipe(Effect.provide(clock), Effect.runPromise);

const landedNumbers = (outcome: Outcome): readonly number[] =>
  pipe(
    outcome.landed,
    Arr.map(({ pull: landed }) => landed.number),
  );

/** @hime5 repositories.land.test.passed */
const PASSED = [{ name: "pr-title", result: "SUCCESS", at: "2026-11-27T00:10:00Z" }];

const ready = (number: number): PullRequest => ({ ...pull(number), checks: PASSED });

/** @hime5 repositories.land.test.reasons */
type Reasons = ReadonlyMap<number, string>;

/** @hime5 repositories.land.test.options */
type Options = Readonly<{
  stale: Reasons;
  staleOnceMerged: Reasons;
  inFlight: Option.Option<Batch>;
  openable: boolean;
  forwardable: boolean;
}>;

/** @hime5 repositories.land.test.setup */
type Setup = Partial<Options> & Readonly<{ pulls: readonly PullRequest[] }>;

/** @hime5 repositories.land.test.numbers */
type Numbers = Ref.Ref<readonly number[]>;

/** @hime5 repositories.land.test.calls */
type Calls = Readonly<{
  abandoned: Ref.Ref<readonly string[]>;
  disabled: Numbers;
  forwarded: Numbers;
  merged: Numbers;
  opened: Ref.Ref<readonly (readonly number[])[]>;
  retargeted: Numbers;
  reported: Numbers;
  updated: Numbers;
}>;

/** @hime5 repositories.land.test.run */
type Run = Readonly<{ outcome: Outcome; calls: Calls }>;

/** @hime5 repositories.land.test.fresh */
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

const hasBranch = ({
  merged,
  branch,
}: Readonly<{ merged: readonly number[]; branch: string }>): boolean =>
  pipe(
    merged,
    Arr.some((number) => branchOf(number) === branch),
  );

const remember = (calls: Numbers, number: number): Effect.Effect<void> =>
  Ref.update(calls, Arr.append(number));

/** @hime5 repositories.land.test.open */
type Open = Ref.Ref<readonly PullRequest[]>;

const retargeted = (entry: PullRequest, number: number): PullRequest => {
  if (entry.number === number) {
    return { ...entry, base: MAIN, checks: PASSED, state: "CLEAN" };
  }
  return entry;
};

const retargetOpen = (open: Open, number: number): Effect.Effect<void> =>
  Ref.update(open, (entries) =>
    pipe(
      entries,
      Arr.map((entry) => retargeted(entry, number)),
    ),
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

const drop = (open: Open, number: number): Effect.Effect<void> =>
  Ref.update(open, (entries) =>
    pipe(
      entries,
      Arr.filter((entry) => entry.number !== number),
    ),
  );

const shaOf = (number: number): string => `sha-${String(number)}`;

const landedSha = (number: number): Effect.Effect<Option.Option<string>> =>
  Effect.succeedSome(shaOf(number));

/** @hime5 repositories.land.test.built */
type Built = Readonly<{ members: readonly PullRequest[]; checks: Batch["checks"] }>;

/** @hime5 repositories.land.test.batch-number */
const BATCH_NUMBER = 99;

const batchOf = ({ members, checks }: Built): Batch => ({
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

/** @hime5 repositories.land.test.no-batch */
const NO_BATCH = Option.none<Batch>();

const fake = Effect.fn(function* fake(
  initial: readonly PullRequest[],
  options: Options,
): Effect.fn.Return<Readonly<{ gateway: Gateway; calls: Calls }>> {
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

/** @hime5 repositories.land.test.defaults */
const DEFAULTS: Options = {
  stale: new Map(),
  staleOnceMerged: new Map(),
  inFlight: Option.none(),
  openable: true,
  forwardable: true,
};

/** @hime5 repositories.land.test.required */
const REQUIRED: ReadonlySet<string> = new Set(["pr-title"]);

/** @hime5 repositories.land.test.context */
const CONTEXT = { defaultBranch: MAIN, redMain: false, required: REQUIRED };

const scenario = Effect.fn(function* scenario({
  pulls,
  ...options
}: Setup): Effect.fn.Return<Run, GitHubRequestFailed> {
  yield* TestClock.setTime(START);
  const { gateway, calls } = yield* fake(pulls, { ...DEFAULTS, ...options });
  const outcome = yield* land({ gateway, context: CONTEXT });
  return { outcome, calls };
});

const shas = (outcome: Outcome): readonly string[] =>
  pipe(
    outcome.landed,
    Arr.map(({ sha }) => sha),
  );

/** @hime5 repositories.land.test.first-pull */
const FIRST_PULL = 1;

/** @hime5 repositories.land.test.second-pull */
const SECOND_PULL = 2;

test("a single ready pull request is merged directly", () =>
  check(
    Effect.gen(function* single() {
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST_PULL)] });
      const opened = yield* Ref.get(calls.opened);

      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL]);
      expect(shas(outcome)).toStrictEqual(["sha-1"]);
      expect(opened).toStrictEqual([]);
    }),
  ));

test("a pull request still being checked holds the batch until the settle time", () =>
  check(
    Effect.gen(function* holds() {
      const waiting = {
        ...pull(SECOND_PULL),
        state: "BLOCKED",
        checks: [{ name: "pr-title", result: "PENDING", at: "2026-11-27T00:10:00Z" }],
      };
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST_PULL), waiting] });
      const merged = yield* Ref.get(calls.merged);

      expect(landedNumbers(outcome)).toStrictEqual([]);
      expect(Option.getOrThrow(outcome.waitUntil)).toBe(START + SETTLE);
      expect(merged).toStrictEqual([]);
    }),
  ));

test("a blocked pull request on which no required check ran is updated so the current checks run", () =>
  check(
    Effect.gen(function* unchecked() {
      const stale = { ...pull(SECOND_PULL), state: "BLOCKED" };
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST_PULL), stale] });
      const updated = yield* Ref.get(calls.updated);
      const merged = yield* Ref.get(calls.merged);

      expect(updated).toStrictEqual([SECOND_PULL]);
      expect(merged).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([]);
    }),
  ));

test("a stacked pull request is retargeted after the one below it lands and lands next", () =>
  check(
    Effect.gen(function* stacked() {
      const below = ready(FIRST_PULL);
      const above = { ...ready(SECOND_PULL), base: below.branch, state: "BLOCKED", checks: [] };
      const { outcome, calls } = yield* scenario({ pulls: [below, above] });
      const moved = yield* Ref.get(calls.retargeted);

      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL, SECOND_PULL]);
      expect(moved).toStrictEqual([SECOND_PULL]);
    }),
  ));

test("a pull request whose version collides with main is updated once and left for its checks", () =>
  check(
    Effect.gen(function* collides() {
      const stale = new Map([[SECOND_PULL, "main changed the version of `/libs/y8/`"]]);
      const { outcome, calls } = yield* scenario({
        pulls: [ready(FIRST_PULL), ready(SECOND_PULL)],
        stale,
      });
      const updated = yield* Ref.get(calls.updated);

      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL]);
      expect(updated).toStrictEqual([SECOND_PULL]);
    }),
  ));

test("a pull request that main moves under after the one before it lands is updated, not merged", () =>
  check(
    Effect.gen(function* movedUnder() {
      const staleOnceMerged = new Map([[SECOND_PULL, "main changed the version of `/libs/y8/`"]]);
      const { outcome, calls } = yield* scenario({
        pulls: [ready(FIRST_PULL), ready(SECOND_PULL)],
        openable: false,
        staleOnceMerged,
      });
      const merged = yield* Ref.get(calls.merged);
      const updated = yield* Ref.get(calls.updated);

      expect(merged).toStrictEqual([FIRST_PULL]);
      expect(updated).toStrictEqual([SECOND_PULL]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL]);
    }),
  ));

test("a conflicting pull request is reported once and does not stop the others", () =>
  check(
    Effect.gen(function* reports() {
      const conflicting = { ...pull(SECOND_PULL), state: "DIRTY" };
      const { outcome, calls } = yield* scenario({ pulls: [ready(FIRST_PULL), conflicting] });
      const reported = yield* Ref.get(calls.reported);

      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL]);
      expect(reported).toStrictEqual([SECOND_PULL]);
    }),
  ));

test("auto-merge that a person turned on is switched off once and a bot's is left alone", () =>
  check(
    Effect.gen(function* autoMerge() {
      const person = { ...ready(FIRST_PULL), autoMerge: true };
      const bot = { ...ready(SECOND_PULL), autoMerge: true, bot: true };
      const { calls } = yield* scenario({ pulls: [person, bot] });
      const disabled = yield* Ref.get(calls.disabled);

      expect(disabled).toStrictEqual([FIRST_PULL]);
    }),
  ));
