import type { Effect, Option } from "effect";
import { Array as Arr, Option as Opt, pipe } from "effect";

import type {
  Context,
  Gateway,
  GitHubRequestFailed,
  Landed,
} from "#/land-queued-pulls/model/gateway.ts";
import type { PullRequest } from "#/land-queued-pulls/model/pull-request.ts";

/** @hime5 repositories.progress.outcome */
export type Outcome = Readonly<{ landed: readonly Landed[]; waitUntil: Option.Option<number> }>;

/** @hime5 repositories.progress.land */
export type Land = Readonly<{ gateway: Gateway; context: Context }>;

/** @hime5 repositories.progress.progress */
export type Progress = Land &
  Readonly<{ round: number; landed: readonly Landed[]; held: ReadonlySet<number> }>;

/** @hime5 repositories.progress.landed-attempt */
export type LandedAttempt = Readonly<{ status: "landed"; landed: Landed }>;

/** @hime5 repositories.progress.held-attempt */
export type HeldAttempt = Readonly<{ status: "held"; number: number }>;

/** @hime5 repositories.progress.attempt */
export type Attempt = LandedAttempt | HeldAttempt;

/** @hime5 repositories.progress.again */
export type Again = (progress: Progress) => Effect.Effect<Outcome, GitHubRequestFailed>;

/** @hime5 repositories.progress.first-round */
export const FIRST_ROUND = 1;

export const isLanded = (found: Attempt): found is LandedAttempt => found.status === "landed";

export const isHeld = (found: Attempt): found is HeldAttempt => found.status === "held";

export const finished = (progress: Progress): Outcome => ({
  landed: progress.landed,
  waitUntil: Opt.none(),
});

const landedOf = (attempts: readonly Attempt[]): readonly Landed[] =>
  pipe(
    attempts,
    Arr.filter(isLanded),
    Arr.map(({ landed }) => landed),
  );

const heldOf = (attempts: readonly Attempt[]): readonly number[] =>
  pipe(
    attempts,
    Arr.filter(isHeld),
    Arr.map(({ number }) => number),
  );

/** @hime5 repositories.progress.advancing */
export type Advancing = Readonly<{ progress: Progress; attempts: readonly Attempt[] }>;

export const advance = ({ progress, attempts }: Advancing): Progress => ({
  ...progress,
  round: progress.round + FIRST_ROUND,
  landed: [...progress.landed, ...landedOf(attempts)],
  held: new Set([...progress.held, ...heldOf(attempts)]),
});

const blocked = (pull: PullRequest): PullRequest => ({ ...pull, state: "BLOCKED", checks: [] });

/** @hime5 repositories.progress.holding */
export type Holding = Readonly<{ open: readonly PullRequest[]; held: ReadonlySet<number> }>;

export const withHeld = ({ open, held }: Holding): readonly PullRequest[] =>
  pipe(
    open,
    Arr.map((pull) => {
      if (held.has(pull.number)) {
        return blocked(pull);
      }
      return pull;
    }),
  );
