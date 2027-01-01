import { Array as Arr, Clock, Duration, Effect, Option, Record as Rec, pipe } from "effect";
import type { HttpClient } from "effect/http";

import type { AppStoreEnv } from "#/api/index.ts";
import type { Windows } from "#/measure-claude-usage/index.ts";

import { RESTS, postRoutine } from "./post-routine.ts";
import {
  changeReception,
  claimed,
  dropped,
  measured,
  noticed,
  openAccounts,
  readReception,
  released,
  unreadAccounts,
  tryReception,
} from "./reception.ts";
import { readRoutine } from "./routine-store.ts";
import type { Routine } from "./routine-store.ts";

/** @hime5 repositories.claude-routine.one */
const ONE = 1;

/** @hime5 repositories.claude-routine.none */
const NONE = 0;

/** @hime5 repositories.claude-routine.unanswered-limit */
const UNANSWERED_LIMIT = 6;

/** @hime5 repositories.claude-routine.answer-limit */
const ANSWER_LIMIT = Duration.toMillis(Duration.fromInputUnsafe("10 minutes"));

/** @hime5 repositories.claude-routine.fire-outcome */
export type FireOutcome = "fired" | "held" | "missing";

/** @hime5 repositories.claude-routine.desk */
export type Desk = Readonly<{
  env: AppStoreEnv;
  measure: (account: string) => Effect.Effect<typeof Windows.Type>;
  hasUnread: Effect.Effect<boolean>;
}>;

/** @hime5 repositories.claude-routine.registered */
type Registered = readonly [account: string, routine: Routine];

const fireOne = (
  env: AppStoreEnv,
  [account, routine]: Registered,
): Effect.Effect<boolean, never, HttpClient.HttpClient> =>
  Effect.gen(function* fireAccount() {
    const at = yield* Clock.currentTimeMillis;
    const isClaimed = yield* tryReception(env, claimed(account, at));
    if (!isClaimed) {
      return true;
    }
    const { isFired, restMillis } = yield* postRoutine(routine);
    if (isFired) {
      yield* Effect.logInfo("claude_routine.fired").pipe(Effect.annotateLogs({ account }));
      return true;
    }
    yield* changeReception(
      env,
      released(account, { restsUntil: at + restMillis, unanswered: NONE }),
    );
    return false;
  });

const fireFirst = (
  env: AppStoreEnv,
  routines: readonly Registered[],
): Effect.Effect<FireOutcome, never, HttpClient.HttpClient> =>
  pipe(
    Arr.head(routines),
    Option.match({
      onNone: () => Effect.succeed<FireOutcome>("held"),
      onSome: (first) =>
        fireOne(env, first).pipe(
          Effect.flatMap((isFired) => {
            if (isFired) {
              return Effect.succeed<FireOutcome>("fired");
            }
            return fireFirst(env, Arr.drop(routines, ONE));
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
        Effect.map(Option.map((routine): Registered => [account, routine])),
      ),
    { concurrency: 1 },
  );
  return Arr.getSomes(found);
});

const accountsOf = (registered: readonly Registered[]): readonly string[] =>
  pipe(
    registered,
    Arr.map(([account]) => account),
  );

const measureAll = ({ env, measure }: Desk, accounts: readonly string[]): Effect.Effect<void> =>
  Effect.forEach(
    accounts,
    (account) =>
      Effect.gen(function* measureAccount() {
        const windows = yield* measure(account);
        const readAt = yield* Clock.currentTimeMillis;
        yield* changeReception(env, measured(account, { ...windows, readAt }));
      }),
    { concurrency: "unbounded", discard: true },
  );

const openRoutines = (env: AppStoreEnv): Effect.Effect<readonly Registered[]> =>
  Effect.gen(function* findOpen() {
    const now = yield* Clock.currentTimeMillis;
    const state = yield* readReception(env);
    return yield* registeredOf(env, openAccounts(state, now));
  });

const missing = (env: AppStoreEnv): Effect.Effect<FireOutcome> =>
  Effect.logWarning("claude_routine.missing").pipe(
    Effect.andThen(changeReception(env, dropped)),
    Effect.as<FireOutcome>("missing"),
  );

const advance = (desk: Desk): Effect.Effect<FireOutcome, never, HttpClient.HttpClient> =>
  Effect.gen(function* advanceWake() {
    const now = yield* Clock.currentTimeMillis;
    const state = yield* readReception(desk.env);
    const registered = yield* registeredOf(desk.env, Rec.keys(state.accounts));
    if (Arr.isReadonlyArrayEmpty(registered)) {
      return yield* missing(desk.env);
    }
    const routines = yield* openRoutines(desk.env);
    if (routines.length > ONE) {
      yield* measureAll(desk, unreadAccounts(state, { open: accountsOf(routines), now }));
    }
    const sorted = yield* openRoutines(desk.env);
    return yield* fireFirst(desk.env, sorted);
  });

/** @internal */
export const fireRoutine = (desk: Desk): Effect.Effect<FireOutcome, never, HttpClient.HttpClient> =>
  Effect.gen(function* fireForNotice() {
    const at = yield* Clock.currentTimeMillis;
    yield* changeReception(desk.env, noticed(at));
    return yield* advance(desk);
  });

const passOn = (desk: Desk, account: string): Effect.Effect<void, never, HttpClient.HttpClient> =>
  Effect.gen(function* passOnUnanswered() {
    const now = yield* Clock.currentTimeMillis;
    yield* changeReception(
      desk.env,
      released(account, { restsUntil: now + RESTS.refused, unanswered: ONE }),
    );
    const { wake } = yield* readReception(desk.env);
    const unanswered = pipe(
      wake,
      Option.match({ onNone: () => NONE, onSome: (held) => held.unanswered }),
    );
    yield* Effect.logWarning("claude_routine.unanswered").pipe(
      Effect.annotateLogs({ account, unanswered }),
    );
    if (unanswered >= UNANSWERED_LIMIT) {
      yield* Effect.logError("claude_routine.given_up");
      yield* changeReception(desk.env, dropped);
      return;
    }
    yield* advance(desk);
  });

const settle = (desk: Desk, account: string): Effect.Effect<void, never, HttpClient.HttpClient> =>
  desk.hasUnread.pipe(
    Effect.flatMap((isUnread) => {
      if (isUnread) {
        return passOn(desk, account);
      }
      return changeReception(desk.env, dropped);
    }),
  );

/** @internal */
export const resumeWake = (desk: Desk): Effect.Effect<void, never, HttpClient.HttpClient> =>
  Effect.gen(function* resumePendingWake() {
    const now = yield* Clock.currentTimeMillis;
    const { wake } = yield* readReception(desk.env);
    if (Option.isNone(wake)) {
      return;
    }
    const { firedTo, at } = wake.value;
    if (Option.isNone(firedTo)) {
      yield* advance(desk);
      return;
    }
    if (now - at >= ANSWER_LIMIT) {
      yield* settle(desk, firedTo.value);
    }
  });
