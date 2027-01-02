import { Duration, Effect, Option, Schema, pipe } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import type { HttpClientResponse } from "effect/http";

import type { Routine } from "./routine-store.ts";

/** @hime5 repositories.post-routine.fire-base */
const FIRE_BASE = "https://api.anthropic.com/v1/claude_code/routines/";

/** @hime5 repositories.post-routine.anthropic-version */
const ANTHROPIC_VERSION = "2023-06-01";

/** @hime5 repositories.post-routine.routine-beta */
const ROUTINE_BETA = "experimental-cc-routine-2026-04-01";

/** @hime5 repositories.post-routine.success */
const SUCCESS = { from: 200, until: 300 } as const;

/** @hime5 repositories.post-routine.overloaded */
const OVERLOADED = 503;

/** @hime5 repositories.post-routine.seconds */
const SECONDS = 1000;

/** @hime5 repositories.post-routine.rests */
export const RESTS = {
  refused: Duration.toMillis(Duration.fromInputUnsafe("1 hour")),
  overloaded: Duration.toMillis(Duration.fromInputUnsafe("3 minutes")),
} as const;

/** @hime5 repositories.post-routine.wake-body */
const WakeBody = Schema.Struct({});

/** @hime5 repositories.post-routine.posted */
type Posted = Readonly<{ isFired: boolean; restMillis: number }>;

const restOf = ({ status, headers }: HttpClientResponse.HttpClientResponse): number => {
  if (status === OVERLOADED) {
    return RESTS.overloaded;
  }
  return pipe(
    Option.fromNullishOr(headers["retry-after"]),
    Option.map(Number),
    Option.filter(Number.isFinite),
    Option.match({ onNone: () => RESTS.refused, onSome: (seconds) => seconds * SECONDS }),
  );
};

/** @internal */
export const postRoutine = (
  routine: Routine,
): Effect.Effect<Posted, never, HttpClient.HttpClient> =>
  HttpClientRequest.post(`${FIRE_BASE}${routine.triggerId}/fire`).pipe(
    HttpClientRequest.bearerToken(routine.token),
    HttpClientRequest.setHeaders({
      "anthropic-version": ANTHROPIC_VERSION,
      "anthropic-beta": ROUTINE_BETA,
    }),
    HttpClientRequest.schemaBodyJson(WakeBody)({}),
    Effect.flatMap((request) => HttpClient.execute(request)),
    Effect.map((response) => ({
      isFired: response.status >= SUCCESS.from && response.status < SUCCESS.until,
      restMillis: restOf(response),
      status: response.status,
    })),
    Effect.tap(({ isFired, restMillis, status }) => {
      if (isFired) {
        return Effect.void;
      }
      return Effect.logWarning("claude_routine.fire_failed").pipe(
        Effect.annotateLogs({ status, restMillis }),
      );
    }),
    Effect.catchCause((cause) =>
      Effect.logWarning("claude_routine.fire_failed", cause).pipe(
        Effect.as({ isFired: false, restMillis: RESTS.overloaded }),
      ),
    ),
  );
