import {
  Array as Arr,
  Clock,
  Duration,
  Effect,
  Option,
  Predicate,
  Record as Rec,
  pipe,
} from "effect";
import type { HttpClient } from "effect/http";

import type { AppStoreEnv } from "#/api/index.ts";

import { RESTS, postRoutine } from "./post-routine.ts";
import {
  answered,
  changeReception,
  dropped,
  fired,
  held,
  openAccounts,
  readReception,
  rested,
  unansweredAfter,
} from "./reception.ts";
import type { ReceptionState } from "./reception.ts";
import { readRoutine } from "./routine-store.ts";
import type { Routine } from "./routine-store.ts";

/** @hime5 repositories.claude-routine.one */
const ONE = 1;

/** @hime5 repositories.claude-routine.first-attempt */
const FIRST_ATTEMPT = 0;

/** @hime5 repositories.claude-routine.unanswered-limit */
const UNANSWERED_LIMIT = 6;

/** @hime5 repositories.claude-routine.answer-limit */
const ANSWER_LIMIT = Duration.toMillis(Duration.fromInputUnsafe("10 minutes"));

/** @hime5 repositories.claude-routine.fire-outcome */
export type FireOutcome = "fired" | "held" | "missing";

/** @hime5 repositories.claude-routine.claude-routine-rpc */
export interface ClaudeRoutineRpc extends Rpc.WorkerEntrypointBranded {
  register: (routine: unknown) => Promise<boolean>;
  answer: (account: string) => Promise<boolean>;
}

/** @hime5 repositories.claude-routine.firing */
type Firing = Readonly<{ env: AppStoreEnv; unanswered: number }>;

const fireOne = (
  { env, unanswered }: Firing,
  account: string,
  routine: Routine,
): Effect.Effect<boolean, never, HttpClient.HttpClient> =>
  Effect.gen(function* fireAccount() {
    const at = yield* Clock.currentTimeMillis;
    const { isFired, restMillis } = yield* postRoutine(routine);
    if (isFired) {
      yield* changeReception(env, fired(account, { at, unanswered }));
      yield* Effect.logInfo("claude_routine.fired").pipe(Effect.annotateLogs({ account }));
      return true;
    }
    yield* changeReception(env, rested(account, at + restMillis));
    return false;
  });

const fireFirst = (
  firing: Firing,
  routines: readonly (readonly [string, Routine])[],
): Effect.Effect<boolean, never, HttpClient.HttpClient> =>
  pipe(
    Arr.head(routines),
    Option.match({
      onNone: () => Effect.succeed(false),
      onSome: ([account, routine]) =>
        fireOne(firing, account, routine).pipe(
          Effect.flatMap((isFired) => {
            if (isFired) {
              return Effect.succeed(true);
            }
            return fireFirst(firing, Arr.drop(routines, ONE));
          }),
        ),
    }),
  );

const registeredOf = Effect.fn(function* registeredOf(
  env: AppStoreEnv,
  accounts: readonly string[],
) {
  const found = yield* Effect.forEach(
    accounts,
    (account) =>
      readRoutine(env, account).pipe(
        Effect.map(Option.map((routine) => [account, routine] as const)),
      ),
    { concurrency: 1 },
  );
  return Arr.getSomes(found);
});

const fire = (firing: Firing): Effect.Effect<FireOutcome, never, HttpClient.HttpClient> =>
  Effect.gen(function* fireOpenAccount() {
    const { env, unanswered } = firing;
    const at = yield* Clock.currentTimeMillis;
    const state = yield* readReception(env);
    const registered = yield* registeredOf(env, Rec.keys(state.accounts));
    if (Arr.isReadonlyArrayEmpty(registered)) {
      yield* Effect.logWarning("claude_routine.missing");
      return "missing";
    }
    const open = yield* registeredOf(env, openAccounts(state, at));
    const isFired = yield* fireFirst(firing, open);
    if (isFired) {
      return "fired";
    }
    yield* changeReception(env, held({ at, unanswered }));
    return "held";
  });

/** @internal */
export const fireRoutine = (
  env: AppStoreEnv,
): Effect.Effect<FireOutcome, never, HttpClient.HttpClient> =>
  fire({ env, unanswered: FIRST_ATTEMPT });

export const answerRoutine = (env: AppStoreEnv, account: string): Effect.Effect<boolean> =>
  Effect.gen(function* answerWake() {
    const routine = yield* readRoutine(env, account);
    if (Option.isNone(routine)) {
      return false;
    }
    yield* changeReception(env, answered(account));
    return true;
  });

const passOn = (
  env: AppStoreEnv,
  wake: NonNullable<ReceptionState["wake"]>,
  account: string,
): Effect.Effect<void, never, HttpClient.HttpClient> =>
  Effect.gen(function* passOnUnanswered() {
    const now = yield* Clock.currentTimeMillis;
    const unanswered = unansweredAfter(wake);
    yield* Effect.logWarning("claude_routine.unanswered").pipe(
      Effect.annotateLogs({ account, unanswered }),
    );
    yield* changeReception(env, rested(account, now + RESTS.refused));
    if (unanswered >= UNANSWERED_LIMIT) {
      yield* Effect.logError("claude_routine.given_up");
      yield* changeReception(env, dropped);
      return;
    }
    yield* fire({ env, unanswered });
  });

/** @internal */
export const resumeWake = (env: AppStoreEnv): Effect.Effect<void, never, HttpClient.HttpClient> =>
  Effect.gen(function* resumePendingWake() {
    const { wake } = yield* readReception(env);
    const now = yield* Clock.currentTimeMillis;
    if (Predicate.isNull(wake)) {
      return;
    }
    if (Predicate.isNull(wake.firedTo)) {
      yield* fire({ env, unanswered: wake.unanswered });
      return;
    }
    if (now - wake.at >= ANSWER_LIMIT) {
      yield* passOn(env, wake, wake.firedTo);
    }
  });
