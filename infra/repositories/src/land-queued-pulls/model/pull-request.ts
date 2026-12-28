import { Array as Arr, Order, pipe } from "effect";

/** @hime5 repositories.pull-request.check */
export type Check = Readonly<{ name: string; result: string; at: string }>;

/** @hime5 repositories.pull-request.pull-request */
export type PullRequest = Readonly<{
  number: number;
  title: string;
  draft: boolean;
  branch: string;
  head: string;
  base: string;
  createdAt: string;
  updatedAt: string;
  state: string;
  bot: boolean;
  autoMerge: boolean;
  nodeId: string;
  commits: readonly string[];
  checks: readonly Check[];
}>;

/** @hime5 repositories.pull-request.ordering */
export type Ordering = Readonly<{ defaultBranch: string; redMain: boolean }>;

/** @hime5 repositories.pull-request.stacked */
export type Stacked = Readonly<{ pull: PullRequest; open: readonly PullRequest[] }>;

/** @hime5 repositories.pull-request.pending */
export const PENDING = "PENDING";

/** @hime5 repositories.pull-request.blocked */
export const BLOCKED = "BLOCKED";

/** @hime5 repositories.pull-request.mergeable */
const MERGEABLE: ReadonlySet<string> = new Set(["CLEAN", "UNSTABLE", "HAS_HOOKS"]);

/** @hime5 repositories.pull-request.broken */
const BROKEN: ReadonlySet<string> = new Set(["ERROR", "FAILURE", "STARTUP_FAILURE", "TIMED_OUT"]);

/** @hime5 repositories.pull-request.awaiting */
const AWAITING: ReadonlySet<string> = new Set([BLOCKED, "UNKNOWN"]);

export const isMergeable = (pull: Pick<PullRequest, "state">): boolean => MERGEABLE.has(pull.state);

export const isBroken = (check: Check): boolean => BROKEN.has(check.result);

export const isPending = (check: Check): boolean => check.result === PENDING;

export const awaitsChecks = (pull: PullRequest): boolean =>
  !pull.draft && AWAITING.has(pull.state) && !pipe(pull.checks, Arr.some(isBroken));

const holdsHead = (pull: PullRequest, other: PullRequest): boolean => {
  if (other.head === pull.head) {
    return other.number < pull.number;
  }
  return pipe(pull.commits, Arr.contains(other.head));
};

export const parentsOf = ({ pull, open }: Stacked): readonly PullRequest[] =>
  pipe(
    open,
    Arr.filter(
      (other) =>
        other.number !== pull.number && (other.branch === pull.base || holdsHead(pull, other)),
    ),
  );

/** @hime5 repositories.pull-request.queue-order */
const queueOrder: readonly [Order.Order<PullRequest>, Order.Order<PullRequest>] = [
  Order.mapInput(Order.String, (pull: PullRequest) => pull.createdAt),
  Order.mapInput(Order.Number, (pull: PullRequest) => pull.number),
];

const isReady = (stacked: Stacked, { defaultBranch, redMain }: Ordering): boolean =>
  !stacked.pull.draft &&
  stacked.pull.base === defaultBranch &&
  isMergeable(stacked.pull) &&
  Arr.isReadonlyArrayEmpty(parentsOf(stacked)) &&
  !(redMain && stacked.pull.bot);

/** @hime5 repositories.pull-request.readiness */
export type Readiness = Readonly<{ open: readonly PullRequest[]; ordering: Ordering }>;

export const readyToMerge = ({ open, ordering }: Readiness): readonly PullRequest[] =>
  pipe(
    open,
    Arr.filter((pull) => isReady({ pull, open }, ordering)),
    Arr.sortBy(...queueOrder),
  );

/** @hime5 repositories.pull-request.orphans */
export type Orphans = Readonly<{ open: readonly PullRequest[]; defaultBranch: string }>;

export const orphaned = ({ open, defaultBranch }: Orphans): readonly PullRequest[] =>
  pipe(
    open,
    Arr.filter(
      (pull) =>
        pull.base !== defaultBranch &&
        !pipe(
          open,
          Arr.some((other) => other.branch === pull.base),
        ),
    ),
  );
