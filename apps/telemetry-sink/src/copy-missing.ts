import { Array as Arr, Effect, HashSet, Option, Stream, pipe } from "effect";

import { storeFailed } from "./store-failed.ts";
import type { StoreFailed } from "./store-failed.ts";

/** @hime5 telemetry-sink.copy-missing.copied-at-once */
const COPIED_AT_ONCE = 400;

/** @hime5 telemetry-sink.copy-missing.copy-concurrency */
const COPY_CONCURRENCY = 6;

/** @hime5 telemetry-sink.copy-missing.page */
type Page = Readonly<{
  objects: readonly Readonly<{ key: string }>[];
}> &
  (Readonly<{ truncated: true; cursor: string }> | Readonly<{ truncated: false }>);

/** @hime5 telemetry-sink.copy-missing.listed */
type Listed = Readonly<{
  list: (options: Readonly<{ cursor?: string }>) => Promise<Page>;
}>;

/** @hime5 telemetry-sink.copy-missing.source */
type Source = Listed &
  Readonly<{
    get: (key: string) => Promise<Readonly<{ arrayBuffer: () => Promise<ArrayBuffer> }> | null>;
  }>;

/** @hime5 telemetry-sink.copy-missing.target */
type Target = Listed &
  Readonly<{
    put: (
      key: string,
      value: ArrayBuffer,
      options: Readonly<{ onlyIf: Readonly<{ etagDoesNotMatch: string }> }>,
    ) => Promise<unknown>;
  }>;

/** @hime5 telemetry-sink.copy-missing.route */
type Route = Readonly<{ from: Source; to: Target }>;

const keysIn = (bucket: Listed): Effect.Effect<readonly string[], StoreFailed> =>
  Stream.paginate({}, (options: Readonly<{ cursor?: string }>) =>
    Effect.tryPromise({ try: () => bucket.list(options), catch: storeFailed }).pipe(
      Effect.map((page) => [
        pipe(
          page.objects,
          Arr.map(({ key }) => key),
        ),
        pipe(
          Option.liftPredicate(page, (found) => found.truncated),
          Option.map(({ cursor }) => ({ cursor })),
        ),
      ]),
    ),
  ).pipe(Stream.runCollect);

const copied = Effect.fn(function* copied({ from, to }: Route, key: string) {
  const found = yield* Effect.tryPromise({ try: () => from.get(key), catch: storeFailed });
  yield* Option.match(Option.fromNullishOr(found), {
    onNone: () => Effect.void,
    onSome: (object) =>
      Effect.tryPromise({
        try: () =>
          object
            .arrayBuffer()
            .then((bytes) => to.put(key, bytes, { onlyIf: { etagDoesNotMatch: "*" } })),
        catch: storeFailed,
      }),
  });
});

export const copyMissing = Effect.fn(function* copyMissing(route: Route) {
  const [before, after] = yield* Effect.all([keysIn(route.from), keysIn(route.to)], {
    concurrency: 2,
  });
  const kept = HashSet.fromIterable(after);
  const missing = pipe(
    before,
    Arr.filter((key) => !HashSet.has(kept, key)),
  );
  yield* Effect.forEach(Arr.take(missing, COPIED_AT_ONCE), (key) => copied(route, key), {
    concurrency: COPY_CONCURRENCY,
    discard: true,
  });
  yield* Effect.logInfo("batches.copied").pipe(Effect.annotateLogs({ missing: missing.length }));
});
