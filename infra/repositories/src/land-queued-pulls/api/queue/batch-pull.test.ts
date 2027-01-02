import { Effect } from "effect";
import { expect, test } from "vite-plus/test";

import { BATCH_TIMEOUT, bodyOf, intact, membersIn, titleOf, verdictOf } from "./batch-pull.ts";
import type { Batch } from "./batch-pull.ts";
import type { PullRequest } from "./pull-request.ts";

/** @hime5 repositories.land-queued-pulls.batch-pull.test.main */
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

/** @hime5 repositories.land-queued-pulls.batch-pull.model-test.first-pull */
const FIRST_PULL = 1;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.overrun */
const OVERRUN = 1;

/** @hime5 repositories.land-queued-pulls.batch-pull.model-test.second-pull */
const SECOND_PULL = 2;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.required */
const REQUIRED: ReadonlySet<string> = new Set(["pr-title"]);

/** @hime5 repositories.land-queued-pulls.batch-pull.test.late */
const LATE = BATCH_TIMEOUT + OVERRUN;

/** @hime5 repositories.land-queued-pulls.batch-pull.test.at */
const AT = "2026-11-27T00:10:00Z";

/** @hime5 repositories.land-queued-pulls.batch-pull.test.members */
const members = [
  { number: FIRST_PULL, branch: "branch-1", head: "head-1", squash: "squash-1" },
  { number: SECOND_PULL, branch: "branch-2", head: "head-2", squash: "squash-2" },
];

/** @hime5 repositories.land-queued-pulls.batch-pull.test.batch */
const batch: Batch = { number: 9, tip: "squash-2", createdAt: 0, members, checks: [] };

test("the body keeps the members so the next run can read them back", () =>
  Effect.runPromise(
    bodyOf(members).pipe(
      Effect.flatMap((body) =>
        Effect.sync(() => {
          expect(membersIn(body)).toStrictEqual(members);
        }),
      ),
    ),
  ));

test("a body without the marker has no members", () => {
  expect(membersIn("hello")).toStrictEqual([]);
});

test("the title names every pull request", () => {
  expect(titleOf([pull(FIRST_PULL), pull(SECOND_PULL)])).toBe("chore(ci): land #1, #2 together");
});

test("the batch passes when every required check succeeded", () => {
  const checks = [{ name: "pr-title", result: "SUCCESS", at: AT }];

  expect(verdictOf({ checks, required: REQUIRED, age: 0 }).status).toBe("passed");
});

test("the batch waits while a required check has not finished", () => {
  const checks = [{ name: "pr-title", result: "PENDING", at: AT }];

  expect(verdictOf({ checks, required: REQUIRED, age: 0 }).status).toBe("pending");
});

test("the batch waits while the required check has not started", () => {
  expect(verdictOf({ checks: [], required: REQUIRED, age: 0 }).status).toBe("pending");
});

test("the batch fails when a check failed", () => {
  const checks = [{ name: "pr-title", result: "FAILURE", at: AT }];

  expect(verdictOf({ checks, required: REQUIRED, age: 0 }).status).toBe("failed");
});

test("the batch fails when a required check never finishes", () => {
  expect(verdictOf({ checks: [], required: REQUIRED, age: LATE }).status).toBe("failed");
});

test("the batch passes at once when nothing is required", () => {
  expect(verdictOf({ checks: [], required: new Set(), age: 0 }).status).toBe("passed");
});

test("the batch holds while every member is open with the head it was built from", () => {
  expect(
    intact({ batch, open: [pull(FIRST_PULL), pull(SECOND_PULL)], defaultBranch: "main" }),
  ).toBe(true);
});

test("the batch breaks when a member got a new head", () => {
  const moved = { ...pull(SECOND_PULL), head: "other" };

  expect(intact({ batch, open: [pull(FIRST_PULL), moved], defaultBranch: "main" })).toBe(false);
});

test("the batch breaks when a member left the queue", () => {
  expect(intact({ batch, open: [pull(FIRST_PULL)], defaultBranch: "main" })).toBe(false);
});
