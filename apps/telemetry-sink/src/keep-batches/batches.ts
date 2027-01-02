import { JSON_EXTENSION } from "@r_masseater/glossary";
import { DateTime, Effect, String as Str } from "effect";

import type { BatchStore } from "#/batch-store.ts";
import { IDENTITY, keepObject } from "#/keep-object.ts";
import { STATUS } from "#/responses.ts";

/** @hime5 telemetry-sink.batches.date-start */
const DATE_START = 0;

/** @hime5 telemetry-sink.batches.date-width */
const DATE_WIDTH = 10;

/** @hime5 telemetry-sink.batches.root */
const ROOT = "batches/";

/** @hime5 telemetry-sink.batches.suffixes */
const SUFFIXES: Readonly<Record<string, string>> = {
  [IDENTITY]: JSON_EXTENSION,
  zstd: ".json.zst",
};

/** @hime5 telemetry-sink.batches.batch */
export interface BatchObject {
  readonly session: string;
  readonly sequence: string;
  readonly now: DateTime.Utc;
  readonly suffix: string;
}

export const batchKey = ({ session, sequence, now, suffix }: BatchObject): string => {
  const day = now.pipe(DateTime.formatIso, Str.slice(DATE_START, DATE_WIDTH));
  return `${ROOT}${day}/${session}/${sequence}${suffix}`;
};

export const putBatch = (
  request: Request,
  session: string,
  sequence: string,
): Effect.Effect<Response, never, BatchStore> =>
  keepObject(request, {
    suffixes: SUFFIXES,
    keyOf: ({ now, suffix }) => Effect.succeed(batchKey({ session, sequence, now, suffix })),
    stored: STATUS.created,
    warning: "telemetry.store_failed",
  });
