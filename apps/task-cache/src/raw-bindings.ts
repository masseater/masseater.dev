import type { AnalyticsEngineDataset, R2Bucket } from "@cloudflare/workers-types";
import type { writeRequestMetric } from "@r_masseater/workers-otel/analytics-engine";
import { Effect, Option } from "effect";

import type { ObjectStore, ResponseStore } from "#/cache-store.ts";
import { storeFailed } from "#/store-failed.ts";

type AnalyticsEngineDatasetLike = Parameters<typeof writeRequestMetric>[0];

/** @internal */
export const objectStoreOf = (raw: R2Bucket): ObjectStore => ({
  get: (key, options) => raw.get(key, options),
  put: (key, value) => raw.put(key, value),
  delete: (keys) => raw.delete([...keys]),
});

/** @internal */
export const datasetOf = (raw: AnalyticsEngineDataset): AnalyticsEngineDatasetLike => ({
  writeDataPoint: ({ blobs, doubles, indexes }): void => {
    raw.writeDataPoint({ blobs: [...blobs], doubles: [...doubles], indexes: [...indexes] });
  },
});

/** @hime5 task-cache.raw-bindings.reused-seconds */
const REUSED_SECONDS = 3600;

/** @hime5 task-cache.raw-bindings.answer-type */
const ANSWER_TYPE = "application/cbor";

const bodyOf = (
  found: Response | undefined,
): Effect.Effect<Option.Option<Uint8Array<ArrayBuffer>>> =>
  Option.match(Option.fromUndefinedOr(found), {
    onNone: () => Effect.succeedNone,
    onSome: (response) =>
      Effect.promise(() => response.arrayBuffer()).pipe(
        Effect.map((body) => Option.some(new Uint8Array(body))),
      ),
  });

/** @internal */
export const responseStoreOf = (raw: Cache): ResponseStore => ({
  match: (url) =>
    Effect.tryPromise({ try: () => raw.match(url), catch: storeFailed }).pipe(
      Effect.flatMap(bodyOf),
      Effect.orElseSucceed(() => Option.none()),
    ),
  put: (url, body) =>
    Effect.promise(() =>
      raw.put(
        url,
        new Response(body, {
          headers: {
            "content-type": ANSWER_TYPE,
            "cache-control": `public, max-age=${String(REUSED_SECONDS)}`,
          },
        }),
      ),
    ).pipe(Effect.catchDefect(() => Effect.void)),
});
