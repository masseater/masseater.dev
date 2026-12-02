import { DateTime, Effect, Result, String as Str } from "effect";

import { acceptedBody } from "#/shared/lib/accepted-body.ts";
import { BatchStore } from "#/shared/lib/batch-store.ts";
import { sha256Hex } from "#/shared/lib/digest.ts";
import { STATUS, status } from "#/shared/lib/responses.ts";
import { storeFailed } from "#/shared/lib/store-failed.ts";

const DATE_START = 0;
const DATE_WIDTH = 10;
const GZIP = "gzip";
const ROOT = "otlp/";
const PLAIN = ".jsonl";
const GZIPPED = ".jsonl.gz";

export interface OtlpObject {
  readonly signal: string;
  readonly now: DateTime.Utc;
  readonly id: string;
  readonly encoding: string | null;
}

const failed = (cause: unknown): Effect.Effect<Response> =>
  Effect.logWarning("telemetry.otlp_store_failed", cause).pipe(
    Effect.as(status(STATUS.serverError)),
  );

const suffixOf = (encoding: string | null): string => {
  if (encoding === GZIP) {
    return GZIPPED;
  }
  return PLAIN;
};

export const otlpKey = ({ signal, now, id, encoding }: OtlpObject): string => {
  const day = now.pipe(DateTime.formatIso, Str.slice(DATE_START, DATE_WIDTH));
  return `${ROOT}${signal}/${day}/${id}${suffixOf(encoding)}`;
};

export const putOtlp = Effect.fn("keepOtlp.putOtlp")(function* putOtlp(
  request: Request,
  signal: string,
) {
  const accepted = yield* acceptedBody(request);
  if (Result.isFailure(accepted)) {
    return accepted.failure;
  }
  const now = yield* DateTime.now;
  const id = yield* sha256Hex(accepted.success);
  const key = otlpKey({ signal, now, id, encoding: request.headers.get("content-encoding") });
  const { BUCKET } = yield* BatchStore;
  return yield* Effect.tryPromise({
    try: () => BUCKET.put(key, accepted.success),
    catch: storeFailed,
  }).pipe(Effect.as(status(STATUS.ok)), Effect.catch(failed));
});
