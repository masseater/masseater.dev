import { Effect, Option, Ref, pipe, Array as Arr } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";

import type { Batch } from "./batch-pull.ts";
import type { GitHubRequestFailed, Gateway } from "./gateway.ts";
import { land } from "./land.ts";
import type { Outcome } from "./progress.ts";
import type { PullRequest } from "./pull-request.ts";

/** @hime5 repositories.land-batch.test.main */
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

/** @hime5 repositories.land-batch.test.batch-number */
const BATCH_NUMBER = 99;

/** @hime5 repositories.land-batch.test.passed */
const PASSED = [{ name: "pr-title", result: "SUCCESS", at: "2026-11-27T00:10:00Z" }];

/** @hime5 repositories.land-batch.test.built */
type Built = Readonly<{ members: readonly PullRequest[]; checks: Batch["checks"] }>;

/** @hime5 repositories.land-batch.test.start */
const START = Date.parse("2026-11-27T00:10:00Z");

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

/** @hime5 repositories.land-batch.test.clock */
const clock = TestClock.layer();

const check = (effect: Effect.Effect<void, GitHubRequestFailed>): Promise<void> =>
  effect.pipe(Effect.provide(clock), Effect.runPromise);

const landedNumbers = (outcome: Outcome): readonly number[] =>
  pipe(
    outcome.landed,
    Arr.map(({ pull: landed }) => landed.number),
  );

const ready = (number: number): PullRequest => ({ ...pull(number), checks: PASSED });

/** @hime5 repositories.land-batch.test.reasons */
type Reasons = ReadonlyMap<number, string>;

/** @hime5 repositories.land-batch.test.options */
type Options = Readonly<{
  stale: Reasons;
  staleOnceMerged: Reasons;
  inFlight: Option.Option<Batch>;
  openable: boolean;
  forwardable: boolean;
}>;

/** @hime5 repositories.land-batch.test.setup */
type Setup = Partial<Options> & Readonly<{ pulls: readonly PullRequest[]; redMain?: boolean }>;

/** @hime5 repositories.land-batch.test.numbers */
type Numbers = Ref.Ref<readonly number[]>;

/** @hime5 repositories.land-batch.test.calls */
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

/** @hime5 repositories.land-batch.test.run */
type Run = Readonly<{ outcome: Outcome; calls: Calls }>;

/** @hime5 repositories.land-batch.test.fresh */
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

/** @hime5 repositories.land-batch.test.open */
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

const numbersOf = (pulls: readonly PullRequest[]): readonly number[] =>
  pipe(
    pulls,
    Arr.map((entry) => entry.number),
  );

/** @hime5 repositories.land-batch.test.no-batch */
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

/** @hime5 repositories.land-batch.test.defaults */
const DEFAULTS: Options = {
  stale: new Map(),
  staleOnceMerged: new Map(),
  inFlight: Option.none(),
  openable: true,
  forwardable: true,
};

/** @hime5 repositories.land-batch.test.required */
const REQUIRED: ReadonlySet<string> = new Set(["pr-title"]);

/** @hime5 repositories.land-batch.test.context */
const CONTEXT = { defaultBranch: MAIN, redMain: false, required: REQUIRED };

const scenario = Effect.fn(function* scenario({
  pulls,
  redMain = false,
  ...options
}: Setup): Effect.fn.Return<Run, GitHubRequestFailed> {
  yield* TestClock.setTime(START);
  const { gateway, calls } = yield* fake(pulls, { ...DEFAULTS, ...options });
  const outcome = yield* land({ gateway, context: { ...CONTEXT, redMain } });
  return { outcome, calls };
});

const shas = (outcome: Outcome): readonly string[] =>
  pipe(
    outcome.landed,
    Arr.map(({ sha }) => sha),
  );

/** @hime5 repositories.land-batch.test.first-pull */
const FIRST_PULL = 1;

/** @hime5 repositories.land-batch.test.second-pull */
const SECOND_PULL = 2;

/** @hime5 repositories.land-batch.test.third-pull */
const THIRD_PULL = 3;

/** @hime5 repositories.land-batch.test.abandoned-batches */
const ABANDONED_BATCHES = 1;

/** @hime5 repositories.land-batch.test.at */
const AT = "2026-11-27T00:10:00Z";

/** @hime5 repositories.land-batch.test.red */
const RED = [{ name: "pr-title", result: "FAILURE", at: AT }];

/** @hime5 repositories.land-batch.test.running */
const RUNNING = [{ name: "pr-title", result: "PENDING", at: AT }];

test("ready pull requests are tested together as one batch before anything lands", () =>
  check(
    Effect.gen(function* opens() {
      const { outcome, calls } = yield* scenario({
        pulls: [ready(THIRD_PULL), ready(FIRST_PULL), ready(SECOND_PULL)],
      });
      const opened = yield* Ref.get(calls.opened);
      const merged = yield* Ref.get(calls.merged);

      expect(opened).toStrictEqual([[FIRST_PULL, SECOND_PULL, THIRD_PULL]]);
      expect(merged).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([]);
    }),
  ));

test("a batch whose check passed moves main once and lands every member", () =>
  check(
    Effect.gen(function* forwards() {
      const members = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members, checks: PASSED }));
      const { outcome, calls } = yield* scenario({ pulls: members, inFlight });
      const forwarded = yield* Ref.get(calls.forwarded);
      const merged = yield* Ref.get(calls.merged);

      expect(forwarded).toStrictEqual([BATCH_NUMBER]);
      expect(merged).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL, SECOND_PULL]);
      expect(shas(outcome)).toStrictEqual(["squash-1", "squash-2"]);
    }),
  ));

test("a batch whose check is still running is left alone", () =>
  check(
    Effect.gen(function* waits() {
      const built = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members: built, checks: RUNNING }));
      const { outcome, calls } = yield* scenario({
        pulls: [...built, ready(THIRD_PULL)],
        inFlight,
      });
      const forwarded = yield* Ref.get(calls.forwarded);
      const opened = yield* Ref.get(calls.opened);

      expect(forwarded).toStrictEqual([]);
      expect(opened).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([]);
    }),
  ));

test("a batch whose check failed lands its first member and tests the others again on top of it", () =>
  check(
    Effect.gen(function* falls() {
      const members = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members, checks: RED }));
      const { outcome, calls } = yield* scenario({ pulls: members, inFlight });
      const abandoned = yield* Ref.get(calls.abandoned);
      const merged = yield* Ref.get(calls.merged);

      const updated = yield* Ref.get(calls.updated);

      expect(abandoned).toHaveLength(ABANDONED_BATCHES);
      expect(merged).toStrictEqual([FIRST_PULL]);
      expect(updated).toStrictEqual([SECOND_PULL]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL]);
    }),
  ));

test("a dropped batch does not land a member whose own check has turned red", () =>
  check(
    Effect.gen(function* turnedRed() {
      const built = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members: built, checks: RED }));
      const broken = { ...ready(FIRST_PULL), state: "BLOCKED", checks: RED };
      const { calls } = yield* scenario({ pulls: [broken, ready(SECOND_PULL)], inFlight });
      const merged = yield* Ref.get(calls.merged);

      expect(merged).toStrictEqual([SECOND_PULL]);
    }),
  ));

test("a member pointed at another branch is not landed on main with its batch", () =>
  check(
    Effect.gen(function* pointedElsewhere() {
      const built = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members: built, checks: PASSED }));
      const { outcome, calls } = yield* scenario({
        pulls: [ready(FIRST_PULL), { ...ready(SECOND_PULL), base: "next" }],
        inFlight,
      });
      const forwarded = yield* Ref.get(calls.forwarded);

      expect(forwarded).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL]);
    }),
  ));

test("a landing that stopped after moving a branch to its squash commit is finished by the next run", () =>
  check(
    Effect.gen(function* resumes() {
      const built = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members: built, checks: PASSED }));
      const { outcome, calls } = yield* scenario({
        pulls: [{ ...ready(FIRST_PULL), head: "squash-1" }, ready(SECOND_PULL)],
        inFlight,
      });
      const abandoned = yield* Ref.get(calls.abandoned);

      expect(abandoned).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL, SECOND_PULL]);
    }),
  ));

test("a dropped batch lands no bot's member while main is red", () =>
  check(
    Effect.gen(function* fallsOnRedMain() {
      const members = [ready(FIRST_PULL), { ...ready(SECOND_PULL), bot: true }];
      const inFlight = Option.some(batchOf({ members, checks: RED }));
      const { calls } = yield* scenario({
        pulls: [...members, ready(THIRD_PULL)],
        inFlight,
        openable: false,
        redMain: true,
      });
      const merged = yield* Ref.get(calls.merged);

      expect(merged).toStrictEqual([FIRST_PULL, THIRD_PULL]);
    }),
  ));

test("a member turned back into a draft is not landed with its batch", () =>
  check(
    Effect.gen(function* drafted() {
      const built = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members: built, checks: PASSED }));
      const { outcome, calls } = yield* scenario({
        pulls: [ready(FIRST_PULL), { ...ready(SECOND_PULL), draft: true }],
        inFlight,
      });
      const forwarded = yield* Ref.get(calls.forwarded);

      expect(forwarded).toStrictEqual([]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL]);
    }),
  ));

test("a batch is rebuilt when a member got a new head", () =>
  check(
    Effect.gen(function* rebuilds() {
      const built = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members: built, checks: PASSED }));
      const moved = { ...ready(SECOND_PULL), head: "pushed-later" };
      const { calls } = yield* scenario({ pulls: [ready(FIRST_PULL), moved], inFlight });
      const abandoned = yield* Ref.get(calls.abandoned);
      const forwarded = yield* Ref.get(calls.forwarded);
      const opened = yield* Ref.get(calls.opened);

      expect(abandoned).toHaveLength(ABANDONED_BATCHES);
      expect(forwarded).toStrictEqual([]);
      expect(opened).toStrictEqual([[FIRST_PULL, SECOND_PULL]]);
    }),
  ));

test("a batch is rebuilt when main moved before it could be fast-forwarded", () =>
  check(
    Effect.gen(function* retries() {
      const members = [ready(FIRST_PULL), ready(SECOND_PULL)];
      const inFlight = Option.some(batchOf({ members, checks: PASSED }));
      const { outcome, calls } = yield* scenario({ pulls: members, inFlight, forwardable: false });
      const abandoned = yield* Ref.get(calls.abandoned);
      const opened = yield* Ref.get(calls.opened);

      expect(abandoned).toHaveLength(ABANDONED_BATCHES);
      expect(opened).toStrictEqual([[FIRST_PULL, SECOND_PULL]]);
      expect(landedNumbers(outcome)).toStrictEqual([]);
    }),
  ));

test("pull requests that cannot be batched are merged one by one", () =>
  check(
    Effect.gen(function* serial() {
      const { outcome } = yield* scenario({
        pulls: [ready(FIRST_PULL), ready(SECOND_PULL)],
        openable: false,
      });

      expect(landedNumbers(outcome)).toStrictEqual([FIRST_PULL, SECOND_PULL]);
    }),
  ));
