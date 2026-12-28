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

/** @hime5 repositories.pull-request.test.first */
const FIRST = 1;

/** @hime5 repositories.pull-request.test.second */
const SECOND = 2;

/** @hime5 repositories.pull-request.test.third */
const THIRD = 3;

/** @hime5 repositories.pull-request.test.fourth */
const FOURTH = 4;

/** @hime5 repositories.pull-request.test.fifth */
const FIFTH = 5;

/** @hime5 repositories.pull-request.test.ordering */
const ORDERING = { defaultBranch: MAIN, redMain: false };

const ready = (open: readonly PullRequest[], redMain = false): readonly number[] => {
  const ordering = { ...ORDERING, redMain };
  return numbers(readyToMerge({ open, ordering }));
};

test("independent pull requests merge together in the order they were opened", () => {
  expect(ready([pull(THIRD), pull(FIRST), pull(SECOND)])).toStrictEqual([FIRST, SECOND, THIRD]);
});

test("a pull request that contains the head of another waits for it", () => {
  const below = pull(FIRST);
  const above = { ...pull(SECOND), commits: ["head-1", "head-2"] };

  expect(numbers(parentsOf({ pull: above, open: [below, above] }))).toStrictEqual([FIRST]);
  expect(ready([below, above])).toStrictEqual([FIRST]);
  expect(ready([above])).toStrictEqual([SECOND]);
});

test("a pull request that targets the branch of another waits for it", () => {
  const below = pull(FIRST);
  const above = { ...pull(SECOND), base: below.branch };

  expect(ready([below, above])).toStrictEqual([FIRST]);
});

test("a whole chain waits one level at a time", () => {
  const first = pull(FIRST);
  const second = { ...pull(SECOND), base: first.branch };
  const third = { ...pull(THIRD), base: second.branch };

  expect(ready([first, second, third])).toStrictEqual([FIRST]);
  expect(ready([second, third])).toStrictEqual([]);
  expect(numbers(orphaned({ open: [second, third], defaultBranch: MAIN }))).toStrictEqual([SECOND]);
});

test("a draft below holds back the pull request above it", () => {
  const below = { ...pull(FIRST), draft: true, state: "DRAFT" };
  const above = { ...pull(SECOND), commits: ["head-1", "head-2"] };

  expect(ready([below, above])).toStrictEqual([]);
});

test("a failing pull request holds back what is stacked on it but not independent ones", () => {
  const broken = { ...pull(FIRST), state: "DIRTY" };
  const above = { ...pull(SECOND), commits: ["head-1", "head-2"] };
  const alone = pull(THIRD);

  expect(ready([broken, above, alone])).toStrictEqual([THIRD]);
});

test("pull requests that are not clean, drafts and other bases are left alone", () => {
  const open = [
    { ...pull(FIRST), state: "BLOCKED" },
    { ...pull(SECOND), state: "BEHIND" },
    { ...pull(THIRD), draft: true, state: "DRAFT" },
    { ...pull(FOURTH), base: "release" },
    { ...pull(FIFTH), state: "UNSTABLE" },
  ];

  expect(ready(open)).toStrictEqual([FIFTH]);
});

test("while main is red, bot pull requests wait and the rest move", () => {
  const open = [{ ...pull(FIRST), bot: true }, pull(SECOND)];

  expect(ready(open, true)).toStrictEqual([SECOND]);
  expect(ready(open)).toStrictEqual([FIRST, SECOND]);
});

test("two pull requests on the same head go in order of their numbers", () => {
  const first = { ...pull(FIRST), head: "same", commits: ["same"] };
  const second = { ...pull(SECOND), head: "same", commits: ["same"] };

  expect(ready([first, second])).toStrictEqual([FIRST]);
});
