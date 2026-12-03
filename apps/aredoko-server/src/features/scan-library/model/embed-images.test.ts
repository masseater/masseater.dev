import { expect, layer } from "@effect/vitest";
import { Array, Effect, Option, pipe } from "effect";

import { EMBEDDING } from "#/shared/database/index.ts";
import { Embedder } from "#/shared/embedding/index.ts";

import {
  BROKEN,
  FIRST,
  FLAKY,
  FOUR_BATCHES,
  GOOD,
  MANY_TRIES,
  MISSHAPEN,
  NONE,
  ONE_BATCH,
  TEN_THOUSAND,
  TWICE,
  brokenEmbedder,
  downEmbedder,
  embed,
  embedUntilDone,
  embedWith,
  flakyEmbedder,
  makeRetriesDue,
  misshapingEmbedder,
  orderedSelectsIn,
  png,
  sometimesDownEmbedder,
} from "./embed-images.test.support.ts";
import {
  addImages,
  addPackage,
  countOf,
  embedderOf,
  imageStates,
  indexInTemporaryFolder,
} from "./library.test.support.ts";

const { done: DONE, pending: PENDING } = EMBEDDING;

layer(indexInTemporaryFolder, { excludeTestServices: true })(
  "embedImages after a passing failure",
  (it) => {
    it.effect("失敗した画像を未処理のまま残し、待ち時間のあとで成功するまでやり直す", () =>
      Effect.gen(function* retriesUntilEmbedded() {
        const packageId = yield* addPackage;
        yield* addImages({
          packageId,
          offset: FIRST,
          pngs: [png(GOOD), png(GOOD), png(FLAKY), png(GOOD)],
        });
        const embedder = yield* flakyEmbedder(TWICE);
        const wait = yield* embedWith(embedder);
        const afterFailure = yield* imageStates;
        yield* embedUntilDone(embedder);
        const [states, vectors] = yield* Effect.all([imageStates, countOf("image_vectors")], {
          concurrency: 1,
        });

        expect({ waits: Option.isSome(wait), afterFailure, states, vectors }).toStrictEqual({
          waits: true,
          afterFailure: [DONE, DONE, PENDING, DONE],
          states: [DONE, DONE, DONE, DONE],
          vectors: [states.length],
        });
      }),
    );
  },
);

layer(indexInTemporaryFolder, { excludeTestServices: true })(
  "embedImages with an image that keeps failing",
  (it) => {
    it.effect("何度失敗しても打ち切らず、やり直すたびに埋め込みを試す", () =>
      Effect.gen(function* neverGivesUp() {
        const packageId = yield* addPackage;
        const { embedder, calls } = yield* brokenEmbedder;
        yield* addImages({ packageId, offset: FIRST, pngs: [png(GOOD), png(BROKEN)] });
        const tries = yield* pipe(
          Effect.andThen(makeRetriesDue, embedWith(embedder)),
          Effect.andThen(calls),
          Effect.replicateEffect(MANY_TRIES),
        );
        const states = yield* imageStates;

        expect(states).toStrictEqual([DONE, PENDING]);
        expect(Array.dedupe(tries)).toHaveLength(MANY_TRIES);
      }),
    );
  },
);

layer(indexInTemporaryFolder, { excludeTestServices: true })(
  "embedImages while the embedder is down",
  (it) => {
    it.effect("埋め込みが止まっている間の画像を未処理に残し、戻ったら全部埋め込む", () =>
      Effect.gen(function* resumesAfterOutage() {
        const packageId = yield* addPackage;
        yield* addImages({ packageId, offset: FIRST, pngs: [png(GOOD), png(GOOD)] });
        const wait = yield* embedWith(downEmbedder);
        const stopped = yield* imageStates;

        expect(Option.isSome(wait)).toBe(true);
        expect(stopped).toStrictEqual([PENDING, PENDING]);

        yield* embedUntilDone(embedderOf({}));
        const restarted = yield* imageStates;

        expect(restarted).toStrictEqual([DONE, DONE]);
      }),
    );
  },
);

layer(indexInTemporaryFolder, { excludeTestServices: true })(
  "embedImages with a vector that cannot be saved",
  (it) => {
    it.effect("同じバッチの保存できる画像は保存し、保存できない画像だけを未処理に残す", () =>
      Effect.gen(function* keepsSavable() {
        const packageId = yield* addPackage;
        yield* addImages({ packageId, offset: FIRST, pngs: [png(GOOD), png(MISSHAPEN)] });
        yield* embedWith(misshapingEmbedder);
        const states = yield* imageStates;

        expect(states).toStrictEqual([DONE, PENDING]);
      }),
    );
  },
);

layer(indexInTemporaryFolder, { excludeTestServices: true })(
  "embedImages over ten thousand images",
  (it) => {
    it.effect(
      "1 万枚の画像を、埋め込みがときどき止まっても 1 枚も残さず埋め込む",
      () =>
        Effect.gen(function* embedsEveryImage() {
          const packageId = yield* addPackage;
          yield* addImages({
            packageId,
            offset: FIRST,
            pngs: Array.makeBy(TEN_THOUSAND, () => png(GOOD)),
          });
          const embedder = yield* sometimesDownEmbedder;
          yield* embedUntilDone(embedder);
          const states = yield* imageStates;
          const vectors = yield* countOf("image_vectors");

          expect(
            pipe(
              states,
              Array.filter((state) => state === DONE),
            ),
          ).toHaveLength(TEN_THOUSAND);
          expect(vectors).toStrictEqual([TEN_THOUSAND]);
        }),
      { timeout: 120_000 },
    );
  },
);

layer(indexInTemporaryFolder, { excludeTestServices: true })(
  "embedImages over several batches",
  (it) => {
    it.effect("未処理の画像を並べ直す回数がバッチの数で増えない", () =>
      Effect.gen(function* selectsOncePerRun() {
        const packageId = yield* addPackage;
        const run = embed.pipe(Effect.provideService(Embedder, embedderOf({})));
        yield* addImages({
          packageId,
          offset: FIRST,
          pngs: Array.makeBy(ONE_BATCH, () => png(GOOD)),
        });
        const single = yield* orderedSelectsIn(run);
        yield* addImages({
          packageId,
          offset: ONE_BATCH,
          pngs: Array.makeBy(FOUR_BATCHES, () => png(GOOD)),
        });
        const several = yield* orderedSelectsIn(run);

        expect(single).toBeGreaterThan(NONE);
        expect(several).toBe(single);

        const states = yield* imageStates;

        expect(states).toStrictEqual(Array.makeBy(ONE_BATCH + FOUR_BATCHES, () => DONE));
      }),
    );
  },
);
