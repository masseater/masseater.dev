import { DateTime, Effect, Option, Record, Result, String as Str } from "effect";

import { acceptedBody } from "#/accepted-body.ts";
import { BatchStore } from "#/batch-store.ts";
import { STATUS, status } from "#/responses.ts";
import { storeFailed } from "#/store-failed.ts";

/** @hime5 telemetry-sink.batches.date-start */
const DATE_START = 0;

/** @hime5 telemetry-sink.batches.date-width */
const DATE_WIDTH = 10;

/** @hime5 telemetry-sink.batches.root */
const ROOT = "batches/";

/** @hime5 telemetry-sink.batches.gzipped */
const GZIPPED = ".json.gz";

/** @hime5 telemetry-sink.batches.compressed */
const COMPRESSED: Readonly<Record<string, string>> = { zstd: ".json.zst" };

const suffixOf = (encoding: string | null): string =>
  Option.fromNullishOr(encoding).pipe(
    Option.flatMap((name) => Record.get(COMPRESSED, name)),
    Option.getOrElse(() => GZIPPED),
  );

const failed = (cause: unknown): Effect.Effect<Response> =>
  Effect.logWarning("telemetry.store_failed", cause).pipe(Effect.as(status(STATUS.serverError)));

/** @hime5 telemetry-sink.batches.batch */
export interface BatchObject {
  readonly session: string;
  readonly sequence: string;
  readonly now: DateTime.Utc;
  readonly encoding: string | null;
}

export const batchKey = ({ session, sequence, now, encoding }: BatchObject): string => {
  const day = now.pipe(DateTime.formatIso, Str.slice(DATE_START, DATE_WIDTH));
  return `${ROOT}${day}/${session}/${sequence}${suffixOf(encoding)}`;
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
  const encoding = request.headers.get("content-encoding");
  const key = batchKey({ session, sequence, now, encoding });
  const { BUCKET } = yield* BatchStore;
  return yield* Effect.tryPromise({
    try: () => BUCKET.put(key, accepted.success),
    catch: storeFailed,
  }).pipe(Effect.as(status(STATUS.created)), Effect.catch(failed));
});
