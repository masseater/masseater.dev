import { DateTime, Effect, String as Str } from "effect";

import type { BatchStore } from "#/batch-store.ts";
import { sha256Hex } from "#/digest.ts";
import { IDENTITY, keepObject } from "#/keep-object.ts";
import { STATUS } from "#/responses.ts";

/** @hime5 telemetry-sink.otlp.date-start */
const DATE_START = 0;

/** @hime5 telemetry-sink.otlp.date-width */
const DATE_WIDTH = 10;

/** @hime5 telemetry-sink.otlp.root */
const ROOT = "otlp/";

/** @hime5 telemetry-sink.otlp.suffixes */
const SUFFIXES: Readonly<Record<string, string>> = {
  [IDENTITY]: ".jsonl",
  gzip: ".jsonl.gz",
  zstd: ".jsonl.zst",
};

/** @hime5 telemetry-sink.otlp.otlp-key-parts */
export interface OtlpKeyParts {
  readonly signal: string;
  readonly now: DateTime.Utc;
  readonly id: string;
  readonly suffix: string;
}

export const otlpKey = ({ signal, now, id, suffix }: OtlpKeyParts): string => {
  const day = now.pipe(DateTime.formatIso, Str.slice(DATE_START, DATE_WIDTH));
  return `${ROOT}${signal}/${day}/${id}${suffix}`;
};

export const putOtlp = (
  request: Request,
  signal: string,
): Effect.Effect<Response, never, BatchStore> =>
  keepObject(request, {
    suffixes: SUFFIXES,
    keyOf: ({ body, now, suffix }) =>
      sha256Hex(body).pipe(Effect.map((id) => otlpKey({ signal, now, id, suffix }))),
    stored: STATUS.ok,
    warning: "telemetry.otlp_store_failed",
  });
