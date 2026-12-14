import { DateTime, Effect, Option, Record, String as Str } from "effect";

import type { BatchStore } from "#/batch-store.ts";
import { sha256Hex } from "#/digest.ts";
import { keepObject } from "#/keep-object.ts";
import { STATUS } from "#/responses.ts";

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

const suffixOf = (encoding: string | null): string =>
  Option.fromNullishOr(encoding).pipe(
    Option.flatMap((name) => Record.get(COMPRESSED, name)),
    Option.getOrElse(() => PLAIN),
  );

export const otlpKey = ({ signal, now, id, encoding }: OtlpObject): string => {
  const day = now.pipe(DateTime.formatIso, Str.slice(DATE_START, DATE_WIDTH));
  return `${ROOT}${signal}/${day}/${id}${suffixOf(encoding)}`;
};

export const putOtlp = (
  request: Request,
  signal: string,
): Effect.Effect<Response, never, BatchStore> =>
  keepObject(request, {
    keyOf: ({ body, now, encoding }) =>
      sha256Hex(body).pipe(Effect.map((id) => otlpKey({ signal, now, id, encoding }))),
    stored: STATUS.ok,
    warning: "telemetry.otlp_store_failed",
  });
