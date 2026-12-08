import { DateTime, Effect, Result, String as Str } from "effect";

import { acceptedBody } from "#/shared/lib/accepted-body.ts";
import { BatchStore } from "#/shared/lib/batch-store.ts";
import { STATUS, status } from "#/shared/lib/responses.ts";
import { storeFailed } from "#/shared/lib/store-failed.ts";

/** @hime5 telemetry-sink.batches.date-start */
const DATE_START = 0;

/** @hime5 telemetry-sink.batches.date-width */
const DATE_WIDTH = 10;

/** @hime5 telemetry-sink.batches.root */
const ROOT = "batches/";

const failed = (cause: unknown): Effect.Effect<Response> =>
  Effect.logWarning("telemetry.store_failed", cause).pipe(Effect.as(status(STATUS.serverError)));

export const batchKey = (session: string, sequence: string, now: DateTime.Utc): string => {
  const day = now.pipe(DateTime.formatIso, Str.slice(DATE_START, DATE_WIDTH));
  return `${ROOT}${day}/${session}/${sequence}.json.gz`;
};

export const putBatch = Effect.fn("keepBatches.putBatch")(function* putBatch(
  request: Request,
  session: string,
  sequence: string,
) {
  const accepted = yield* acceptedBody(request);
  if (Result.isFailure(accepted)) {
    return accepted.failure;
  }
  const now = yield* DateTime.now;
  const { BUCKET } = yield* BatchStore;
  return yield* Effect.tryPromise({
    try: () => BUCKET.put(batchKey(session, sequence, now), accepted.success),
    catch: storeFailed,
  }).pipe(Effect.as(status(STATUS.created)), Effect.catch(failed));
});
