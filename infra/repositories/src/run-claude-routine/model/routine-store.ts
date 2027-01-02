import { Effect, Option, Schema } from "effect";

import { readSealed, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

import { changeReception, opened } from "./reception.ts";

/** @hime5 repositories.routine-store.routine-prefix */
const ROUTINE_PREFIX = "claude_routine:";

/** @hime5 repositories.routine-store.account-name */
export const AccountName = Schema.String.check(Schema.isPattern(/^[a-z0-9][a-z0-9-]*$/u));

/** @hime5 repositories.routine-store.claude-token */
export const ClaudeToken = Schema.String.check(Schema.isPattern(/^sk-ant-oat01-[0-9A-Za-z_-]+$/u));

/** @hime5 repositories.routine-store.routine-schema */
const RoutineSchema = Schema.Struct({
  triggerId: Schema.String.check(Schema.isPattern(/^trig_[0-9A-Za-z]+$/u)),
  token: ClaudeToken,
});

/** @hime5 repositories.routine-store.registration */
const Registration = Schema.Struct({ account: AccountName, ...RoutineSchema.fields });

/** @hime5 repositories.routine-store.claude-routine-rpc */
export interface ClaudeRoutineRpc extends Rpc.WorkerEntrypointBranded {
  register: (routine: unknown) => Promise<boolean>;
  registerUsageToken: (registration: unknown) => Promise<boolean>;
}

export type Routine = typeof RoutineSchema.Type;

/** @hime5 repositories.routine-store.routine-json */
const RoutineJson = Schema.fromJsonString(RoutineSchema);

const rowOf = (account: string): string => `${ROUTINE_PREFIX}${account}`;

export const registerRoutine = ({
  env,
  routine,
}: Readonly<{ env: AppStoreEnv; routine: unknown }>): Effect.Effect<boolean> =>
  Effect.gen(function* saveRoutine() {
    const { account, triggerId, token } = yield* Schema.decodeUnknownEffect(Registration)(routine);
    const plaintext = yield* Schema.encodeEffect(RoutineJson)({ triggerId, token });
    yield* writeSealed({ env, name: rowOf(account), plaintext });
    yield* changeReception(env, opened(account));
    yield* Effect.logInfo("claude_routine.registered").pipe(Effect.annotateLogs({ account }));
    return true;
  }).pipe(
    Effect.catchCause((cause) =>
      Effect.logWarning("claude_routine.register_rejected", cause).pipe(Effect.as(false)),
    ),
  );

export const readRoutine = (
  env: AppStoreEnv,
  account: string,
): Effect.Effect<Option.Option<Routine>> =>
  readSealed({ env, name: rowOf(account) }).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeedNone,
        onSome: (plaintext) => Schema.decodeEffect(RoutineJson)(plaintext).pipe(Effect.asSome),
      }),
    ),
    Effect.catchCause((cause) =>
      Effect.logError("claude_routine.unreadable", cause).pipe(Effect.as(Option.none<Routine>())),
    ),
  );
