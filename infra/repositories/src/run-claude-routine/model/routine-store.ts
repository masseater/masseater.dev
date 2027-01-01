import { ClaudeRoutineSchema } from "@masseater.dev/portal-protocol";
import { Effect, Option, Schema, Struct } from "effect";

import { readSealed, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

import { changeReception, opened } from "./reception.ts";

/** @hime5 repositories.routine-store.routine-prefix */
const ROUTINE_PREFIX = "claude_routine:";

/** @hime5 repositories.routine-store.routine-schema */
const RoutineSchema = ClaudeRoutineSchema.mapFields(Struct.omit(["account"]));

export type Routine = typeof RoutineSchema.Type;

/** @hime5 repositories.routine-store.routine-json */
const RoutineJson = Schema.fromJsonString(RoutineSchema);

const rowOf = (account: string): string => `${ROUTINE_PREFIX}${account}`;

export const registerRoutine = ({
  env,
  routine,
}: Readonly<{ env: AppStoreEnv; routine: unknown }>): Effect.Effect<boolean> =>
  Effect.gen(function* saveRoutine() {
    const { account, triggerId, token } =
      yield* Schema.decodeUnknownEffect(ClaudeRoutineSchema)(routine);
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
