import { pipe, Array as Arr } from "effect";
import { expect, test } from "vite-plus/test";

import { orphaned, parentsOf, readyToMerge } from "./pull-request.ts";
import type { PullRequest } from "./pull-request.ts";

/** @hime5 repositories.pull-request.test.main */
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

/** @hime5 repositories.pull-request.test.first-pull */
const FIRST_PULL = 1;

/** @hime5 repositories.pull-request.test.second-pull */
const SECOND_PULL = 2;

/** @hime5 repositories.pull-request.test.third-pull */
const THIRD_PULL = 3;

/** @hime5 repositories.pull-request.test.fourth-pull */
const FOURTH_PULL = 4;

/** @hime5 repositories.pull-request.test.fifth-pull */
const FIFTH_PULL = 5;

/** @hime5 repositories.pull-request.test.ordering */
const ORDERING = { defaultBranch: MAIN, redMain: false };

const ready = (open: readonly PullRequest[], redMain = false): readonly number[] => {
  const ordering = { ...ORDERING, redMain };
  return numbers(readyToMerge({ open, ordering }));
};

test("independent pull requests merge together in the order they were opened", () => {
  expect(ready([pull(THIRD_PULL), pull(FIRST_PULL), pull(SECOND_PULL)])).toStrictEqual([
    FIRST_PULL,
    SECOND_PULL,
    THIRD_PULL,
  ]);
});

test("a pull request that contains the head of another waits for it", () => {
  const below = pull(FIRST_PULL);
  const above = { ...pull(SECOND_PULL), commits: ["head-1", "head-2"] };

  expect(numbers(parentsOf({ pull: above, open: [below, above] }))).toStrictEqual([FIRST_PULL]);
  expect(ready([below, above])).toStrictEqual([FIRST_PULL]);
  expect(ready([above])).toStrictEqual([SECOND_PULL]);
});

test("a pull request that targets the branch of another waits for it", () => {
  const below = pull(FIRST_PULL);
  const above = { ...pull(SECOND_PULL), base: below.branch };

  expect(ready([below, above])).toStrictEqual([FIRST_PULL]);
});

test("a whole chain waits one level at a time", () => {
  const first = pull(FIRST_PULL);
  const second = { ...pull(SECOND_PULL), base: first.branch };
  const third = { ...pull(THIRD_PULL), base: second.branch };

  expect(ready([first, second, third])).toStrictEqual([FIRST_PULL]);
  expect(ready([second, third])).toStrictEqual([]);
  expect(numbers(orphaned({ open: [second, third], defaultBranch: MAIN }))).toStrictEqual([
    SECOND_PULL,
  ]);
});

test("a draft below holds back the pull request above it", () => {
  const below = { ...pull(FIRST_PULL), draft: true, state: "DRAFT" };
  const above = { ...pull(SECOND_PULL), commits: ["head-1", "head-2"] };

  expect(ready([below, above])).toStrictEqual([]);
});

test("a failing pull request holds back what is stacked on it but not independent ones", () => {
  const broken = { ...pull(FIRST_PULL), state: "DIRTY" };
  const above = { ...pull(SECOND_PULL), commits: ["head-1", "head-2"] };
  const alone = pull(THIRD_PULL);

  expect(ready([broken, above, alone])).toStrictEqual([THIRD_PULL]);
});

test("pull requests that are not clean, drafts and other bases are left alone", () => {
  const open = [
    { ...pull(FIRST_PULL), state: "BLOCKED" },
    { ...pull(SECOND_PULL), state: "BEHIND" },
    { ...pull(THIRD_PULL), draft: true, state: "DRAFT" },
    { ...pull(FOURTH_PULL), base: "release" },
    { ...pull(FIFTH_PULL), state: "UNSTABLE" },
  ];

  expect(ready(open)).toStrictEqual([FIFTH_PULL]);
});

test("while main is red, bot pull requests wait and the rest move", () => {
  const open = [{ ...pull(FIRST_PULL), bot: true }, pull(SECOND_PULL)];

  expect(ready(open, true)).toStrictEqual([SECOND_PULL]);
  expect(ready(open)).toStrictEqual([FIRST_PULL, SECOND_PULL]);
});

test("two pull requests on the same head go in order of their numbers", () => {
  const first = { ...pull(FIRST_PULL), head: "same", commits: ["same"] };
  const second = { ...pull(SECOND_PULL), head: "same", commits: ["same"] };

  expect(ready([first, second])).toStrictEqual([FIRST_PULL]);
});
