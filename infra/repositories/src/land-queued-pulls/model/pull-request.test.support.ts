import { Array as Arr, pipe } from "effect";

import type { PullRequest } from "#/land-queued-pulls/model/pull-request.ts";

/** @hime5 repositories.pull-request.test.support.main */
export const MAIN = "main";

export const pull = (number: number): PullRequest => ({
  number,
  title: `change ${String(number)}`,
  draft: false,
  branch: `branch-${String(number)}`,
  head: `head-${String(number)}`,
  base: MAIN,
  createdAt: `2026-11-27T00:00:0${String(number)}Z`,
  state: "CLEAN",
  bot: false,
  autoMerge: false,
  nodeId: `node-${String(number)}`,
  commits: [`head-${String(number)}`],
  checks: [],
});

export const numbers = (pulls: readonly PullRequest[]): readonly number[] =>
  pipe(
    pulls,
    Arr.map((entry) => entry.number),
  );
