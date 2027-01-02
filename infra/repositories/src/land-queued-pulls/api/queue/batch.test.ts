import { pipe, Array as Arr } from "effect";
import { expect, test } from "vite-plus/test";

import { SETTLE, lacksRequiredChecks, planBatch } from "./batch.ts";
import type { PullRequest } from "./pull-request.ts";

/** @hime5 repositories.batch.test.main */
const MAIN = "main";

const numbers = (pulls: readonly PullRequest[]): readonly number[] =>
  pipe(
    pulls,
    Arr.map((entry) => entry.number),
  );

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

/** @hime5 repositories.batch.test.first-pull */
const FIRST_PULL = 1;

/** @hime5 repositories.batch.test.second-pull */
const SECOND_PULL = 2;

/** @hime5 repositories.batch.test.halving-divisor */
const HALVING_DIVISOR = 2;

/** @hime5 repositories.batch.test.third-pull */
const THIRD_PULL = 3;

/** @hime5 repositories.batch.test.ordering */
const ORDERING = { defaultBranch: MAIN, redMain: false };

/** @hime5 repositories.batch.test.passed-at */
const PASSED_AT = Date.parse("2026-11-27T00:10:00Z");

/** @hime5 repositories.batch.test.passed */
const PASSED = [{ name: "pr-title", result: "SUCCESS", at: "2026-11-27T00:10:00Z" }];
const ready = (number: number): PullRequest => ({ ...pull(number), checks: PASSED });
const slow = (number: number): PullRequest => ({ ...pull(number), state: "BLOCKED" });

/** @hime5 repositories.batch.test.half-settle */
const HALF_SETTLE = SETTLE / HALVING_DIVISOR;

test("nothing queued is idle", () => {
  expect(planBatch({ open: [slow(FIRST_PULL)], ordering: ORDERING, now: PASSED_AT })).toStrictEqual(
    {
      status: "idle",
    },
  );
});

test("ready pull requests land together when no other pull request is still being checked", () => {
  const plan = planBatch({
    open: [ready(SECOND_PULL), ready(FIRST_PULL)],
    ordering: ORDERING,
    now: PASSED_AT,
  });

  expect(plan.status).toBe("land");
  expect(plan.status === "land" && numbers(plan.pulls)).toStrictEqual([FIRST_PULL, SECOND_PULL]);
});

test("ready pull requests wait for one that is still being checked, until the settle time", () => {
  const open = [ready(FIRST_PULL), slow(SECOND_PULL)];

  expect(planBatch({ open, ordering: ORDERING, now: PASSED_AT + HALF_SETTLE })).toStrictEqual({
    status: "wait",
    until: PASSED_AT + SETTLE,
  });
});

test("after the settle time the ready ones land without the slow one", () => {
  const open = [ready(FIRST_PULL), slow(SECOND_PULL), ready(THIRD_PULL)];
  const plan = planBatch({ open, ordering: ORDERING, now: PASSED_AT + SETTLE });

  expect(plan.status === "land" && numbers(plan.pulls)).toStrictEqual([FIRST_PULL, THIRD_PULL]);
});

test("a pull request that failed its check does not hold the batch", () => {
  const failed = {
    ...pull(SECOND_PULL),
    state: "BLOCKED",
    checks: [{ name: "pr-title", result: "FAILURE", at: "2026-11-27T00:10:00Z" }],
  };
  const plan = planBatch({ open: [ready(FIRST_PULL), failed], ordering: ORDERING, now: PASSED_AT });

  expect(plan.status).toBe("land");
});

test("while main is red a slow bot pull request does not hold the batch", () => {
  const bot = { ...pull(SECOND_PULL), state: "BLOCKED", bot: true };
  const plan = planBatch({
    open: [ready(FIRST_PULL), bot],
    ordering: { ...ORDERING, redMain: true },
    now: PASSED_AT,
  });

  expect(plan.status).toBe("land");
});

/** @hime5 repositories.batch.test.pushed-at */
const PUSHED_AT = Date.parse("2026-11-27T01:00:00Z");

const lacks = (entry: PullRequest, now: number): boolean =>
  lacksRequiredChecks({ pull: entry, defaultBranch: MAIN, now });

test("only a blocked pull request with no required check after the settle time lacks its checks", () => {
  const created = Date.parse(pull(FIRST_PULL).createdAt);
  const unchecked = slow(FIRST_PULL);
  const running = {
    ...slow(SECOND_PULL),
    checks: [{ name: "pr-title", result: "PENDING", at: "2026-11-27T00:10:00Z" }],
  };

  expect([
    lacks(unchecked, created + SETTLE),
    lacks(unchecked, created + HALF_SETTLE),
    lacks({ ...unchecked, updatedAt: "2026-11-27T01:00:00Z" }, PUSHED_AT + HALF_SETTLE),
    lacks(running, PASSED_AT + SETTLE),
    lacks({ ...unchecked, draft: true }, PASSED_AT + SETTLE),
    lacks(ready(THIRD_PULL), PASSED_AT + SETTLE),
  ]).toStrictEqual([true, false, false, false, false, false]);
});
