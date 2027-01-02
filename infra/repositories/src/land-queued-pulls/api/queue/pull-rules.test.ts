import { Option } from "effect";
import { expect, test } from "vite-plus/test";

import type { PullRequest } from "./pull-request.ts";
import { problemOf } from "./pull-rules.ts";
import { checkOf, latestChecks } from "./required-checks.ts";
import { sharedVersions } from "./shared-versions.ts";

/** @hime5 repositories.pull-rules.test.main */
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

/** @hime5 repositories.pull-rules.test.first-pull */
const FIRST_PULL = 1;

/** @hime5 repositories.pull-rules.test.second-pull */
const SECOND_PULL = 2;

/** @hime5 repositories.pull-rules.test.third-pull */
const THIRD_PULL = 3;

/** @hime5 repositories.pull-rules.test.fourth-pull */
const FOURTH_PULL = 4;

const judged = (target: ReturnType<typeof pull>): Option.Option<string> =>
  problemOf({ pull: target, defaultBranch: MAIN });

test("only the latest result of each required check counts, and a pending run wins", () => {
  const entries = [
    { name: "pr-title", result: "FAILURE", at: "2026-11-27T00:00:01Z" },
    { name: "pr-title", result: "SUCCESS", at: "2026-11-27T00:00:02Z" },
    { name: "other", result: "FAILURE", at: "2026-11-27T00:00:01Z" },
    { name: "verify", result: "SUCCESS", at: "2026-11-27T00:00:01Z" },
    { name: "verify", result: "PENDING", at: "2026-11-27T00:00:00Z" },
  ];

  expect(latestChecks({ entries, required: new Set(["pr-title", "verify"]) })).toStrictEqual([
    { name: "pr-title", result: "SUCCESS", at: "2026-11-27T00:00:02Z" },
    { name: "verify", result: "PENDING", at: "2026-11-27T00:00:00Z" },
  ]);
});

test("a conflict or a failed required check is a problem, a draft never is", () => {
  const conflicting = { ...pull(FIRST_PULL), state: "DIRTY" };

  expect(Option.getOrThrow(judged(conflicting))).toContain("conflicts with `main`");

  const failed = {
    ...pull(SECOND_PULL),
    state: "BLOCKED",
    checks: [{ name: "pr-title", result: "FAILURE", at: "" }],
  };

  expect(Option.getOrThrow(judged(failed))).toContain("`pr-title`");

  const draft = { ...pull(THIRD_PULL), draft: true, state: "DIRTY" };
  const clean = pull(FOURTH_PULL);

  expect(Option.isNone(judged(draft))).toBe(true);
  expect(Option.isNone(judged(clean))).toBe(true);
});

const bump = (filename: string): { filename: string; patch: string } => ({
  filename,
  patch: '@@ -1,4 +1,4 @@\n {\n   "name": "pkg",\n-  "version": "0.1.0",\n+  "version": "0.2.0",',
});

test("a version that the default branch changed under a workspace this pull request changes is shared", () => {
  const defaultChanges = [bump("libs/y8/package.json"), bump("libs/msch/package.json")];
  const pullFiles = ["libs/y8/src/rule.ts", "README.md"];

  expect(sharedVersions({ defaultChanges, pullFiles })).toStrictEqual(["libs/y8/"]);
});

test("a version change elsewhere or a manifest change that keeps the version is not shared", () => {
  const dependencyOnly = {
    filename: "libs/y8/package.json",
    patch: '@@ -9 +9 @@\n-    "effect": "4.0.0",\n+    "effect": "4.0.1",',
  };
  const pullFiles = ["libs/y8/src/rule.ts"];

  expect(
    sharedVersions({ defaultChanges: [bump("libs/msch/package.json")], pullFiles }),
  ).toStrictEqual([]);
  expect(sharedVersions({ defaultChanges: [dependencyOnly], pullFiles })).toStrictEqual([]);
  expect(sharedVersions({ defaultChanges: [], pullFiles })).toStrictEqual([]);
});

test("the root version covers every file", () => {
  const result = sharedVersions({
    defaultChanges: [bump("package.json")],
    pullFiles: ["apps/web/src/main.ts"],
  });

  expect(result).toStrictEqual([""]);
});

test("a workspace whose name extends another is a different workspace", () => {
  const result = sharedVersions({
    defaultChanges: [bump("libs/y8/package.json")],
    pullFiles: ["libs/y8-presets/a.ts"],
  });

  expect(result).toStrictEqual([]);
});

test("a job that is not completed is pending, a completed one carries its upper-cased conclusion", () => {
  const running = checkOf({ name: "pr-title", status: "in_progress", started_at: "t1" });
  const finished = checkOf({
    name: "pr-title",
    status: "completed",
    conclusion: "success",
    started_at: "t1",
    completed_at: "t2",
  });
  const unfinished = checkOf({ name: "verify", status: "queued" });
  const vanished = checkOf({ name: "verify", status: "completed", started_at: "t1" });

  expect(running).toStrictEqual({ name: "pr-title", result: "PENDING", at: "t1" });
  expect(finished).toStrictEqual({ name: "pr-title", result: "SUCCESS", at: "t2" });
  expect(unfinished).toStrictEqual({ name: "verify", result: "PENDING", at: "" });
  expect(vanished).toStrictEqual({ name: "verify", result: "", at: "t1" });
});
