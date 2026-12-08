import { Option } from "effect";
import { expect, it } from "vite-plus/test";

import { flowOf } from "./flow.ts";
import type { PullRequestHistory } from "./flow.ts";

/** @hime5 work-metrics.flow.test.minute */
const MINUTE = 60_000;

/** @hime5 work-metrics.flow.test.committed */
const COMMITTED = 0;

/** @hime5 work-metrics.flow.test.last-commit */
const LAST_COMMIT = 10;

/** @hime5 work-metrics.flow.test.opened */
const OPENED = 40;

/** @hime5 work-metrics.flow.test.queued */
const QUEUED = 41;

/** @hime5 work-metrics.flow.test.ejected */
const EJECTED = 45;

/** @hime5 work-metrics.flow.test.requeued */
const REQUEUED = 50;

/** @hime5 work-metrics.flow.test.updated */
const UPDATED = 52;

/** @hime5 work-metrics.flow.test.first-check-end */
const FIRST_CHECK_END = 44;

/** @hime5 work-metrics.flow.test.updated-check-end */
const UPDATED_CHECK_END = 56;

/** @hime5 work-metrics.flow.test.rerun-start */
const RERUN_START = 55;

/** @hime5 work-metrics.flow.test.rerun-end */
const RERUN_END = 58;

/** @hime5 work-metrics.flow.test.merged */
const MERGED = 60;

/** @hime5 work-metrics.flow.test.queued-events */
const QUEUED_EVENTS = 3;

const at = (minutes: number): number => minutes * MINUTE;

/** @hime5 work-metrics.flow.test.history */
const HISTORY: PullRequestHistory = {
  repository: "masseater/masseater.dev",
  number: 1,
  createdAt: at(OPENED),
  events: [
    { kind: "committed", at: at(COMMITTED), sha: "a", merge: false },
    { kind: "committed", at: at(LAST_COMMIT), sha: "b", merge: false },
    { kind: "queued", at: at(QUEUED) },
    { kind: "dequeued", at: at(EJECTED) },
    { kind: "queued", at: at(REQUEUED) },
    { kind: "committed", at: at(UPDATED), sha: "c", merge: true },
    { kind: "merged", at: at(MERGED) },
  ],
  checks: [
    { sha: "b", name: "verify", start: at(QUEUED), end: at(FIRST_CHECK_END) },
    { sha: "c", name: "verify", start: at(UPDATED), end: at(UPDATED_CHECK_END) },
    { sha: "c", name: "verify", start: at(RERUN_START), end: at(RERUN_END) },
  ],
};

it("キューに入ってからマージまでを CI と待ちに分ける", () => {
  expect(flowOf(HISTORY)).toStrictEqual(
    Option.some({
      repository: "masseater/masseater.dev",
      number: 1,
      totalSeconds: 1200,
      beforeQueueSeconds: 60,
      queueSeconds: 600,
      ciSeconds: 360,
      queueWaitSeconds: 240,
      pushAfterCommitSeconds: 1800,
      branchUpdates: 1,
      ejections: 1,
      checkReruns: 1,
    }),
  );
});

it("マージされていない PR は数えない", () => {
  expect(
    flowOf({ ...HISTORY, events: HISTORY.events.slice(COMMITTED, QUEUED_EVENTS) }),
  ).toStrictEqual(Option.none());
});
