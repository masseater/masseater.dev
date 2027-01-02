import { Array as Arr, Option, pipe, Number as Num } from "effect";

import { coveredMillis } from "./intervals.ts";

/** @hime5 work-metrics.flow.flow-event */
export type FlowEvent =
  | Readonly<{ kind: "committed"; at: number; sha: string; merge: boolean }>
  | Readonly<{ kind: "queued" | "dequeued" | "merged"; at: number }>;

/** @hime5 work-metrics.flow.check-run */
export type CheckRun = Readonly<{ sha: string; name: string; start: number; end: number }>;

/** @hime5 work-metrics.flow.pull-request-history */
export type PullRequestHistory = Readonly<{
  repository: string;
  number: number;
  createdAt: number;
  events: readonly FlowEvent[];
  checks: readonly CheckRun[];
}>;

/** @hime5 work-metrics.flow.flow */
export type Flow = Readonly<{
  repository: string;
  number: number;
  totalSeconds: number;
  beforeQueueSeconds: number;
  queueSeconds: number;
  ciSeconds: number;
  queueWaitSeconds: number;
  pushAfterCommitSeconds: number;
  branchUpdates: number;
  ejections: number;
  checkReruns: number;
}>;

/** @hime5 work-metrics.flow.millis-per-second */
const MILLIS_PER_SECOND = 1000;

/** @hime5 work-metrics.flow.no-duration */
const NO_DURATION = 0;

const seconds = (millis: number): number =>
  Math.round(Math.max(millis, NO_DURATION) / MILLIS_PER_SECOND);

const timesOf = (events: readonly FlowEvent[], kind: FlowEvent["kind"]): readonly number[] =>
  pipe(
    events,
    Arr.filter((event) => event.kind === kind),
    Arr.map((event) => event.at),
  );

const lastCommitBefore = (history: PullRequestHistory): Option.Option<number> =>
  pipe(
    history.events,
    Arr.filter((event) => event.kind === "committed" && !event.merge),
    Arr.map((event) => event.at),
    Arr.filter((at) => at <= history.createdAt),
    Arr.last,
  );

const countAfter =
  (start: number) =>
  (events: readonly FlowEvent[]): number =>
    pipe(
      events,
      Arr.filter((event) => event.kind === "committed" && event.merge && event.at >= start),
      Arr.length,
    );

const reruns = (checks: readonly CheckRun[]): number =>
  checks.length -
  pipe(
    checks,
    Arr.dedupeWith((left, right) => left.sha === right.sha && left.name === right.name),
    Arr.length,
  );

const inQueue =
  (start: number, end: number) =>
  (check: CheckRun): boolean =>
    Num.between(check.start, { minimum: start, maximum: end });

const flowUntil =
  (history: PullRequestHistory) =>
  (merged: number): Flow => {
    const queued = Option.getOrElse(Arr.head(timesOf(history.events, "queued")), () => merged);
    const lastQueued = Option.getOrElse(Arr.last(timesOf(history.events, "queued")), () => merged);
    const queueChecks = pipe(history.checks, Arr.filter(inQueue(lastQueued, merged)));
    const ci = coveredMillis(queueChecks);
    const queue = merged - lastQueued;
    return {
      repository: history.repository,
      number: history.number,
      totalSeconds: seconds(merged - history.createdAt),
      beforeQueueSeconds: seconds(queued - history.createdAt),
      queueSeconds: seconds(queue),
      ciSeconds: seconds(ci),
      queueWaitSeconds: seconds(queue - ci),
      pushAfterCommitSeconds: seconds(
        history.createdAt - Option.getOrElse(lastCommitBefore(history), () => history.createdAt),
      ),
      branchUpdates: countAfter(queued)(history.events),
      ejections: timesOf(history.events, "dequeued").length,
      checkReruns: reruns(history.checks),
    };
  };

export const flowOf = (history: PullRequestHistory): Option.Option<Flow> =>
  pipe(timesOf(history.events, "merged"), Arr.last, Option.map(flowUntil(history)));
