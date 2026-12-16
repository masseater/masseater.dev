import { Effect, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { readRow, readSealed, takeRow, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

/** @hime5 repositories.claude-routine.routine-key */
const ROUTINE_KEY = "claude_routine";

/** @hime5 repositories.claude-routine.fire-base */
const FIRE_BASE = "https://api.anthropic.com/v1/claude_code/routines/";

/** @hime5 repositories.claude-routine.anthropic-version */
const ANTHROPIC_VERSION = "2023-06-01";

/** @hime5 repositories.claude-routine.routine-beta */
const ROUTINE_BETA = "experimental-cc-routine-2026-04-01";

/** @hime5 repositories.claude-routine.project */
const Project = Schema.String.check(Schema.isPattern(/^[a-z0-9][a-z0-9-]{0,39}$/u));

/** @hime5 repositories.claude-routine.routine-schema */
const RoutineSchema = Schema.Struct({
  triggerId: Schema.String.check(Schema.isPattern(/^trig_[0-9A-Za-z]+$/u)),
  token: Schema.String.check(Schema.isPattern(/^sk-ant-oat01-[0-9A-Za-z_-]+$/u)),
});

/** @hime5 repositories.claude-routine.registration */
const Registration = Schema.Struct({
  ...RoutineSchema.fields,
  project: Schema.optionalKey(Project),
});

type Routine = typeof RoutineSchema.Type;

/** @hime5 repositories.claude-routine.routine-json */
const RoutineJson = Schema.fromJsonString(RoutineSchema);

/** @hime5 repositories.claude-routine.wake-body */
const WakeBody = Schema.Struct({});

/** @hime5 repositories.claude-routine.fire-outcome */
export type FireOutcome = "fired" | "missing" | "rejected";

/** @hime5 repositories.claude-routine.claude-routine-rpc */
export interface ClaudeRoutineRpc extends Rpc.WorkerEntrypointBranded {
  register: (routine: unknown) => Promise<boolean>;
  fire: (project?: string) => Promise<FireOutcome>;
  unregister: (project?: string) => Promise<boolean>;
}

const rowOf = (project: Option.Option<string>): string =>
  Option.match(project, {
    onNone: () => ROUTINE_KEY,
    onSome: (name) => `${ROUTINE_KEY}:${name}`,
  });

export const registerRoutine = ({
  env,
  routine,
}: Readonly<{ env: AppStoreEnv; routine: unknown }>): Effect.Effect<boolean> =>
  Schema.decodeUnknownEffect(Registration)(routine).pipe(
    Effect.flatMap(({ project, ...valid }) =>
      Schema.encodeEffect(RoutineJson)(valid).pipe(
        Effect.flatMap((plaintext) =>
          writeSealed({ env, name: rowOf(Option.fromNullishOr(project)), plaintext }),
        ),
      ),
    ),
    Effect.andThen(Effect.logInfo("claude_routine.registered")),
    Effect.as(true),
    Effect.catchCause((cause) =>
      Effect.logWarning("claude_routine.register_rejected", cause).pipe(Effect.as(false)),
    ),
  );

const readRoutine = ({
  env,
  project,
}: Readonly<{ env: AppStoreEnv; project: Option.Option<string> }>): Effect.Effect<
  Option.Option<Routine>
> =>
  readSealed({ env, name: rowOf(project) }).pipe(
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

export const unregisterRoutine = ({
  env,
  project,
}: Readonly<{ env: AppStoreEnv; project: Option.Option<string> }>): Effect.Effect<boolean> => {
  const name = rowOf(project);
  const valid =
    Option.isNone(project) || Option.isSome(project.pipe(Option.filter(Schema.is(Project))));
  return Effect.gen(function* unregister() {
    if (!valid) {
      return false;
    }
    const stored = yield* readRow({ env, name });
    const removed = yield* Option.match(stored, {
      onNone: () => Effect.succeed(false),
      onSome: (expected) => takeRow({ env, name, expected }),
    });
    yield* Effect.logInfo("claude_routine.unregistered").pipe(
      Effect.annotateLogs({ name, removed }),
    );
    return removed;
  }).pipe(
    Effect.catchCause((cause) =>
      Effect.logWarning("claude_routine.unregister_failed", cause).pipe(Effect.as(false)),
    ),
  );
};

const post = (routine: Routine): Effect.Effect<FireOutcome, never, HttpClient.HttpClient> =>
  HttpClientRequest.post(`${FIRE_BASE}${routine.triggerId}/fire`).pipe(
    HttpClientRequest.bearerToken(routine.token),
    HttpClientRequest.setHeaders({
      "anthropic-version": ANTHROPIC_VERSION,
      "anthropic-beta": ROUTINE_BETA,
    }),
    HttpClientRequest.schemaBodyJson(WakeBody)({}),
    Effect.flatMap((request) => HttpClient.execute(request)),
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.as<FireOutcome>("fired"),
    Effect.catchCause((cause) =>
      Effect.logWarning("claude_routine.fire_failed", cause).pipe(
        Effect.as<FireOutcome>("rejected"),
      ),
    ),
  );

/** @internal */
export const fireRoutine = Effect.fn("claude_routine.fire")(function* fire(
  env: AppStoreEnv,
  project: Option.Option<string>,
) {
  const named = project.pipe(Option.filter(Schema.is(Project)));
  const stored = yield* Option.match(project, {
    onNone: () => readRoutine({ env, project }),
    onSome: () =>
      Option.match(named, {
        onNone: () => Effect.succeedNone,
        onSome: () => readRoutine({ env, project: named }),
      }),
  });
  return yield* Option.match(stored, {
    onNone: () =>
      Effect.logWarning("claude_routine.missing").pipe(Effect.as<FireOutcome>("missing")),
    onSome: post,
  });
});
