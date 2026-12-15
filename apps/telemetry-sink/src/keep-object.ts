import { DateTime, Effect, Option, Record, Result } from "effect";

import { acceptedBody } from "./accepted-body.ts";
import { BatchStore } from "./batch-store.ts";
import { STATUS, status } from "./responses.ts";
import { storeFailed } from "./store-failed.ts";

/** @hime5 telemetry-sink.keep-object.identity */
export const IDENTITY = "identity";

/** @hime5 telemetry-sink.keep-object.received */
export interface Received {
  readonly body: ArrayBuffer;
  readonly now: DateTime.Utc;
  readonly suffix: string;
}

/** @hime5 telemetry-sink.keep-object.plan */
export interface KeepPlan {
  readonly suffixes: Readonly<Record<string, string>>;
  readonly keyOf: (received: Received) => Effect.Effect<string>;
  readonly stored: number;
  readonly warning: string;
}

export const keepObject = Effect.fn("keepObject")(function* keepObject(
  request: Request,
  plan: KeepPlan,
) {
  const accepted = yield* acceptedBody(request);
  if (Result.isFailure(accepted)) {
    return accepted.failure;
  }
  const suffix = Record.get(plan.suffixes, request.headers.get("content-encoding") ?? IDENTITY);
  if (Option.isNone(suffix)) {
    return status(STATUS.unsupportedEncoding);
  }
  const now = yield* DateTime.now;
  const key = yield* plan.keyOf({ body: accepted.success, now, suffix: suffix.value });
  const { BUCKET } = yield* BatchStore;
  return yield* Effect.tryPromise({
    try: () => BUCKET.put(key, accepted.success),
    catch: storeFailed,
  }).pipe(
    Effect.as(status(plan.stored)),
    Effect.catch((error) =>
      Effect.logWarning(plan.warning, error).pipe(Effect.as(status(STATUS.serverError))),
    ),
  );
});
