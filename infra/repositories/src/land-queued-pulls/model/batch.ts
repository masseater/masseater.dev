import { Array as Arr, DateTime, Duration, Match, Option, Order, pipe } from "effect";

import { awaitsChecks, isPending, readyToMerge } from "#/land-queued-pulls/model/pull-request.ts";
import type { Ordering, PullRequest } from "#/land-queued-pulls/model/pull-request.ts";

/** @hime5 repositories.batch.plan */
export type Plan =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "wait"; until: number }>
  | Readonly<{ status: "land"; pulls: readonly PullRequest[] }>;

/** @hime5 repositories.batch.timing */
export type Timing = Readonly<{
  open: readonly PullRequest[];
  ordering: Ordering;
  now: number;
}>;

/** @hime5 repositories.batch.settle */
export const SETTLE = Duration.toMillis(Duration.fromInputUnsafe("3 minutes"));

/** @hime5 repositories.batch.never */
const NEVER = 0;

/** @hime5 repositories.batch.blocked */
const BLOCKED = "BLOCKED";

/** @hime5 repositories.batch.idle */
const IDLE: Plan = { status: "idle" };

const epochOf = (text: string): number =>
  pipe(
    DateTime.make(text),
    Option.map(DateTime.toEpochMillis),
    Option.getOrElse(() => NEVER),
  );

export const readySince = (pull: PullRequest): number =>
  pipe(
    pull.checks,
    Arr.filter((check) => !isPending(check)),
    Arr.map((check) => epochOf(check.at)),
    Arr.append(epochOf(pull.createdAt)),
    Arr.max(Order.Number),
  );

const stillChecking = ({ open, ordering }: Pick<Timing, "open" | "ordering">): boolean =>
  pipe(
    open,
    Arr.some(
      (pull) =>
        pull.base === ordering.defaultBranch &&
        !(ordering.redMain && pull.bot) &&
        awaitsChecks(pull),
    ),
  );

const deadlineOf = (ready: Arr.NonEmptyReadonlyArray<PullRequest>): number =>
  pipe(ready, Arr.map(readySince), Arr.min(Order.Number)) + SETTLE;

const decide = (ready: Arr.NonEmptyReadonlyArray<PullRequest>, timing: Timing): Plan => {
  const deadline = deadlineOf(ready);
  return Match.value({ checking: stillChecking(timing), late: timing.now >= deadline }).pipe(
    Match.when({ checking: true, late: false }, (): Plan => ({ status: "wait", until: deadline })),
    Match.orElse((): Plan => ({ status: "land", pulls: ready })),
  );
};

/** @hime5 repositories.batch.unchecked */
export type Unchecked = Readonly<{ pull: PullRequest; defaultBranch: string; now: number }>;

export const lacksRequiredChecks = ({ pull, defaultBranch, now }: Unchecked): boolean =>
  !pull.draft &&
  pull.base === defaultBranch &&
  pull.state === BLOCKED &&
  Arr.isReadonlyArrayEmpty(pull.checks) &&
  now - epochOf(pull.createdAt) >= SETTLE;

export const planBatch = (timing: Timing): Plan => {
  const ready = readyToMerge(timing);
  if (!Arr.isReadonlyArrayNonEmpty(ready)) {
    return IDLE;
  }
  return decide(ready, timing);
};
