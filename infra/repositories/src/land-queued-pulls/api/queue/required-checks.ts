import { Array as Arr, Order, String as Str, pipe } from "effect";

import { PENDING, isPending } from "./pull-request.ts";
import type { Check } from "./pull-request.ts";

/** @hime5 repositories.pull-rules.pending-first-then-latest */
const pendingFirstThenLatest: readonly [Order.Order<Check>, Order.Order<Check>] = [
  Order.mapInput(Order.flip(Order.Boolean), isPending),
  Order.mapInput(Order.flip(Order.String), (check: Check) => check.at),
];

/** @hime5 repositories.pull-rules.newest */
const NEWEST = 1;

/** @hime5 repositories.pull-rules.completed */
const COMPLETED = "completed";

/** @hime5 repositories.pull-rules.job */
export type Job = Readonly<{
  name: string;
  status: string;
  conclusion?: string | null | undefined;
  started_at?: string | null | undefined;
  completed_at?: string | null | undefined;
}>;

export const checkOf = (job: Job): Check => {
  if (job.status !== COMPLETED) {
    return { name: job.name, result: PENDING, at: job.started_at ?? "" };
  }
  return {
    name: job.name,
    result: Str.toUpperCase(job.conclusion ?? ""),
    at: job.completed_at ?? job.started_at ?? "",
  };
};

/** @hime5 repositories.pull-rules.latest */
export type Latest = Readonly<{ entries: readonly Check[]; required: ReadonlySet<string> }>;

export const latestChecks = ({ entries, required }: Latest): readonly Check[] =>
  pipe(
    entries,
    Arr.map((entry) => entry.name),
    Arr.dedupe,
    Arr.filter((name) => required.has(name)),
    Arr.flatMap((name) =>
      pipe(
        entries,
        Arr.filter((entry) => entry.name === name),
        Arr.sortBy(...pendingFirstThenLatest),
        Arr.take(NEWEST),
      ),
    ),
  );
