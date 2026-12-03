import { Array, Effect, MutableRef, Option, Ref, String, Tracer, pipe } from "effect";
import { SqlClient } from "effect/sql";

import { ASSET_ORDER } from "#/shared/database/index.ts";
import { Embedder } from "#/shared/embedding/index.ts";

import { embedImages } from "./embed-images.ts";
import { embedderOf, vectorsFor } from "./library.test.support.ts";

/** @internal */
export const GOOD = 1;
/** @internal */
export const FLAKY = 2;
/** @internal */
export const MISSHAPEN = 3;
/** @internal */
export const BROKEN = 4;
const KIND_BYTE = 0;
const UNIT = 1;
/** @internal */
export const NONE = 0;
/** @internal */
export const FIRST = 0;
/** @internal */
export const TWICE = 2;
/** @internal */
export const MANY_TRIES = 12;
const EVERY_SEVENTH = 7;
/** @internal */
export const TEN_THOUSAND = 10_000;
/** @internal */
export const ONE_BATCH = 8;
/** @internal */
export const FOUR_BATCHES = 32;
const QUERY_TEXT = "db.query.text";

/** @internal */
export const png = (kind: number): Uint8Array => new Uint8Array([kind]);

const isKind =
  (kind: number) =>
  (image: Uint8Array): boolean =>
    image.at(KIND_BYTE) === kind;

/** @internal */
export const embed = embedImages(() => Effect.void);

/** @internal */
export const flakyEmbedder = Effect.fn("flakyEmbedder")(function* flakyEmbedder(failures: number) {
  const remaining = yield* Ref.make(failures);
  return embedderOf({
    embedImages: (pngs) => {
      if (!pipe(pngs, Array.some(isKind(FLAKY)))) {
        return vectorsFor(pngs);
      }
      return Ref.modify(remaining, (left) => [left > NONE, Math.max(left - UNIT, NONE)]).pipe(
        Effect.flatMap((fails) => {
          if (fails) {
            return Effect.die("embedder is down");
          }
          return vectorsFor(pngs);
        }),
      );
    },
  });
});

/** @internal */
export const brokenEmbedder = Effect.gen(function* brokenEmbedder() {
  const calls = yield* Ref.make(NONE);
  const embedder = embedderOf({
    embedImages: (pngs) => {
      if (!pipe(pngs, Array.some(isKind(BROKEN)))) {
        return vectorsFor(pngs);
      }
      return Ref.update(calls, (count) => count + UNIT).pipe(
        Effect.andThen(Effect.die("unreadable image")),
      );
    },
  });
  return { embedder, calls: Ref.get(calls) };
});

/** @internal */
export const downEmbedder = embedderOf({ embedImages: () => Effect.die("embedder is down") });

/** @internal */
export const sometimesDownEmbedder = Effect.gen(function* sometimesDownEmbedder() {
  const calls = yield* Ref.make(NONE);
  return embedderOf({
    embedImages: (pngs) =>
      Ref.updateAndGet(calls, (count) => count + UNIT).pipe(
        Effect.flatMap((count) => {
          if (count % EVERY_SEVENTH === NONE) {
            return Effect.die("embedder is down");
          }
          return vectorsFor(pngs);
        }),
      ),
  });
});

/** @internal */
export const makeRetriesDue = Effect.gen(function* makeRetriesDue() {
  const sql = yield* SqlClient.SqlClient;
  yield* sql`update images set retry_at = 0`;
});

/** @internal */
export const embedWith = Effect.fn("embedWith")(function* embedWith(
  embedder: typeof Embedder.Service,
) {
  return yield* embed.pipe(Effect.provideService(Embedder, embedder));
});

/** @internal */
export const embedUntilDone = Effect.fn("embedUntilDone")(function* embedUntilDone(
  embedder: typeof Embedder.Service,
) {
  yield* Effect.andThen(makeRetriesDue, embedWith(embedder)).pipe(
    Effect.repeat({ while: (wait) => Option.isSome(wait) }),
  );
});

/** @internal */
export const misshapingEmbedder = embedderOf({
  embedImages: (pngs) =>
    vectorsFor(pngs).pipe(
      Effect.map((vectors) =>
        pipe(
          vectors,
          Array.zip(pngs),
          Array.map(([vector, image]) => {
            if (isKind(MISSHAPEN)(image)) {
              return [UNIT];
            }
            return vector;
          }),
        ),
      ),
    ),
});

/** @internal */
export const orderedSelectsIn = Effect.fn("orderedSelectsIn")(function* countOrderedSelects<
  Failure,
  Requirements,
>(run: Effect.Effect<void, Failure, Requirements>) {
  const spans = MutableRef.make<readonly Tracer.NativeSpan[]>([]);
  const tracer = Tracer.make({
    span: (options) => {
      const span = new Tracer.NativeSpan(options);
      MutableRef.update(spans, Array.append(span));
      return span;
    },
  });
  yield* Effect.withTracer(run, tracer);
  return pipe(
    MutableRef.get(spans),
    Array.filter((span) =>
      pipe(globalThis.String(span.attributes.get(QUERY_TEXT)), String.includes(ASSET_ORDER)),
    ),
    Array.length,
  );
});
