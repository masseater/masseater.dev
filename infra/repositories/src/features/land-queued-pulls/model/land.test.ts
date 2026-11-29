import { Array as Arr, Effect, Option, Ref, pipe } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";

import { SETTLE } from "./batch.ts";
import { land } from "./land.ts";
import type { Gateway, Outcome } from "./land.ts";
import { MAIN, pull } from "./pull-request.test.support.ts";
import type { PullRequest } from "./pull-request.ts";

const FIRST = 1;
const SECOND = 2;
const THIRD = 3;
const START = Date.parse("2026-11-27T00:10:00Z");
const PASSED = [{ name: "up-to-date", result: "SUCCESS", at: "2026-11-27T00:10:00Z" }];
const CONTEXT = { defaultBranch: MAIN, redMain: false };

const ready = (number: number): PullRequest => ({ ...pull(number), checks: PASSED });

type Numbers = Ref.Ref<readonly number[]>;

type Calls = Readonly<{
  merged: Numbers;
  retargeted: Numbers;
  reported: Numbers;
  updated: Numbers;
}>;

type Reasons = ReadonlyMap<number, string>;

const remember = (calls: Numbers, number: number): Effect.Effect<void> =>
  Ref.update(calls, Arr.append(number));

const retargeted = (entry: PullRequest, number: number): PullRequest => {
  if (entry.number === number) {
    return { ...entry, base: MAIN, checks: PASSED, state: "CLEAN" };
  }
  return entry;
};

const fresh: Effect.Effect<Calls> = Effect.all(
  {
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

const fake = (
  initial: readonly PullRequest[],
  stale: Reasons,
): Effect.Effect<Readonly<{ gateway: Gateway; calls: Calls }>> =>
  Effect.gen(function* fakeGateway() {
    const open = yield* Ref.make(initial);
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
      staleness: (target) => Effect.succeed(Option.fromNullishOr(stale.get(target.number))),
      updateBranch: (found) => remember(calls.updated, found.pull.number),
      merge: (target) =>
        remember(calls.merged, target.number).pipe(
          Effect.andThen(drop(open, target.number)),
          Effect.andThen(landedSha(target.number)),
        ),
    };
    return { gateway, calls };
  });

type Run = Readonly<{ outcome: Outcome; calls: Calls }>;

const clock = TestClock.layer();

const scenario = (
  initial: readonly PullRequest[],
  stale: Reasons = new Map(),
): Effect.Effect<Run> =>
  Effect.gen(function* runLand() {
    yield* TestClock.setTime(START);
    const { gateway, calls } = yield* fake(initial, stale);
    const outcome = yield* land({ gateway, context: CONTEXT });
    return { outcome, calls };
  });

const check = (effect: Effect.Effect<void>): Promise<void> =>
  Effect.runPromise(Effect.provide(effect, clock));

const landedNumbers = (outcome: Outcome): readonly number[] =>
  pipe(
    outcome.landed,
    Arr.map(({ pull: landed }) => landed.number),
  );

const shas = (outcome: Outcome): readonly string[] =>
  pipe(
    outcome.landed,
    Arr.map(({ sha }) => sha),
  );

test("every ready pull request lands in one batch, in the order they were opened", () =>
  check(
    Effect.gen(function* batch() {
      const { outcome } = yield* scenario([ready(THIRD), ready(FIRST), ready(SECOND)]);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST, SECOND, THIRD]);
      expect(shas(outcome)).toStrictEqual(["sha-1", "sha-2", "sha-3"]);
    }),
  ));

test("a pull request still being checked holds the batch until the settle time", () =>
  check(
    Effect.gen(function* holds() {
      const waiting = { ...pull(SECOND), state: "BLOCKED" };
      const { outcome, calls } = yield* scenario([ready(FIRST), waiting]);
      const merged = yield* Ref.get(calls.merged);
      expect(landedNumbers(outcome)).toStrictEqual([]);
      expect(Option.getOrThrow(outcome.waitUntil)).toBe(START + SETTLE);
      expect(merged).toStrictEqual([]);
    }),
  ));

test("a stacked pull request is retargeted after the one below it lands and lands next", () =>
  check(
    Effect.gen(function* stacked() {
      const below = ready(FIRST);
      const above = { ...ready(SECOND), base: below.branch, state: "BLOCKED", checks: [] };
      const { outcome, calls } = yield* scenario([below, above]);
      const moved = yield* Ref.get(calls.retargeted);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST, SECOND]);
      expect(moved).toStrictEqual([SECOND]);
    }),
  ));

test("a pull request whose version collides with main is updated once and left for its checks", () =>
  check(
    Effect.gen(function* collides() {
      const stale = new Map([[SECOND, "main changed the version of `/libs/y8/`"]]);
      const { outcome, calls } = yield* scenario([ready(FIRST), ready(SECOND)], stale);
      const updated = yield* Ref.get(calls.updated);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST]);
      expect(updated).toStrictEqual([SECOND]);
    }),
  ));

test("a conflicting pull request is reported once and does not stop the others", () =>
  check(
    Effect.gen(function* reports() {
      const conflicting = { ...pull(SECOND), state: "DIRTY" };
      const { outcome, calls } = yield* scenario([ready(FIRST), conflicting]);
      const reported = yield* Ref.get(calls.reported);
      expect(landedNumbers(outcome)).toStrictEqual([FIRST]);
      expect(reported).toStrictEqual([SECOND]);
    }),
  ));
