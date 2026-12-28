import { makeD1, makeR2 } from "@r_masseater/kelvorin";
import type { toAnalyticsDataPoint } from "@r_masseater/workers-otel/analytics-engine";
import { Array as Arr, Effect, Option, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import type { CacheBindings, ObjectStore, StoredObject } from "#/cache-store.ts";

import { fetchCache } from "./cache.ts";

type AnalyticsEngineDataPoint = ReturnType<typeof toAnalyticsDataPoint>;

/** @hime5 task-cache.cache.test.http-not-found */
const HTTP_NOT_FOUND = 404;

/** @hime5 task-cache.cache.test.fetch-path */
const FETCH_PATH = "/projects/unknown-namespace/fetch";

/** @hime5 task-cache.cache.test.one-point */
const ONE_POINT = 1;

/** @hime5 task-cache.cache.test.first-index */
const FIRST_INDEX = 0;

/** @hime5 task-cache.cache.test.database */
const database = makeD1({
  migrations: new URL("../drizzle", import.meta.url).href,
  tables: ["entries", "public_namespaces", "spending"],
});

/** @hime5 task-cache.cache.test.objects */
const objects = makeR2();

/** @hime5 task-cache.cache.test.readable */
type Readable = Readonly<{ arrayBuffer: () => Promise<ArrayBuffer> }>;

const storedOf = (object: Readable): Effect.Effect<StoredObject> =>
  Effect.promise(() => object.arrayBuffer()).pipe(
    Effect.map((bytes) => ({
      body: new Blob([bytes]).stream(),
      arrayBuffer: () => Promise.resolve(bytes),
    })),
  );

const readObject = (object: Readable | null): Effect.Effect<StoredObject | null> =>
  pipe(
    Option.fromNullishOr(object),
    Option.map(storedOf),
    Effect.transposeOption,
    Effect.map(Option.getOrNull),
  );

const makeHarness = (): Effect.Effect<
  Readonly<{
    points: readonly AnalyticsEngineDataPoint[];
    bindings: CacheBindings;
  }>
> =>
  Effect.all({ DB: database.database, found: objects.bucket }, { concurrency: "unbounded" }).pipe(
    Effect.map(({ DB, found }) => {
      const points: AnalyticsEngineDataPoint[] = [];
      const bindings: CacheBindings = {
        DB,
        BUCKET: {
          get: (key, options) =>
            Effect.runPromise(
              Effect.promise(() => found.get(key, options)).pipe(Effect.flatMap(readObject)),
            ),
          put: (key, value) => found.put(key, value),
          delete: (keys) => found.delete([...keys]),
        } satisfies ObjectStore,
        LIMITER: { limit: () => Promise.resolve({ success: true }) },
        RESPONSES: {
          match: () => Effect.succeedNone,
          put: () => Effect.void,
        },
        REQUEST_METRICS: {
          writeDataPoint: (point): void => {
            points.push(point);
          },
        },
      };
      return { points, bindings };
    }),
  );

test("records Analytics Engine request stats on fetch calls", () =>
  Effect.gen(function* verifiesMetricWrite() {
    const { points, bindings } = yield* makeHarness();
    const request = new Request(`https://task-cache.masseater.dev${FETCH_PATH}`, {
      method: "POST",
      headers: { "cf-bot-category": "automated" },
    });
    const response = yield* fetchCache(request, bindings);
    const blobs = pipe(
      Arr.get(points, FIRST_INDEX),
      Option.flatMap((point) => Option.fromUndefinedOr(point.blobs)),
      Option.getOrElse((): readonly string[] => []),
    );
    const statusDouble = pipe(
      Arr.get(points, FIRST_INDEX),
      Option.flatMap((point) => Option.fromUndefinedOr(point.doubles)),
      Option.flatMap((doubles) => Arr.get(doubles, FIRST_INDEX)),
    );

    expect(response.status).toBe(HTTP_NOT_FOUND);
    expect(points).toHaveLength(ONE_POINT);
    expect(blobs).toStrictEqual(["masseater-dev-task-cache", FETCH_PATH, "miss", "automated"]);
    expect(statusDouble).toStrictEqual(Option.some(HTTP_NOT_FOUND));
  }).pipe(Effect.runPromise));
