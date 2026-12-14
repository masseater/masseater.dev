import { DateTime, Effect, Option, Record, Result, String as Str } from "effect";

import { acceptedBody } from "#/accepted-body.ts";
import { BatchStore } from "#/batch-store.ts";
import { sha256Hex } from "#/digest.ts";
import { STATUS, status } from "#/responses.ts";
import { storeFailed } from "#/store-failed.ts";

/** @hime5 telemetry-sink.otlp.date-start */
const DATE_START = 0;

/** @hime5 telemetry-sink.otlp.date-width */
const DATE_WIDTH = 10;

/** @hime5 telemetry-sink.otlp.root */
const ROOT = "otlp/";

/** @hime5 telemetry-sink.otlp.plain */
const PLAIN = ".jsonl";

/** @hime5 telemetry-sink.otlp.compressed */
const COMPRESSED: Readonly<Record<string, string>> = { gzip: ".jsonl.gz", zstd: ".jsonl.zst" };

/** @hime5 telemetry-sink.otlp.object */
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

const suffixOf = (encoding: string | null): string =>
  Option.fromNullishOr(encoding).pipe(
    Option.flatMap((name) => Record.get(COMPRESSED, name)),
    Option.getOrElse(() => PLAIN),
  );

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
