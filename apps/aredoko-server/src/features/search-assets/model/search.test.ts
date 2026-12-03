import { expect, layer } from "@effect/vitest";
import { Array, Effect, pipe } from "effect";

import {
  EVERYWHERE,
  LIMIT,
  MOST,
  indexInTemporaryFolder,
  pathnamesOf,
  seedMixed,
  seedNames,
  seedVectors,
} from "./search.test.support.ts";
import { search } from "./search.ts";

layer(indexInTemporaryFolder, { excludeTestServices: true })(
  "search in a scope with nearer vectors outside it",
  (it) => {
    it.effect("パッケージの外に近いアセットが 200 個を超えてあっても、中のアセットを返す", () =>
      Effect.gen(function* findsInPackage() {
        const cabin = yield* seedVectors;
        const inPackage = yield* search({
          query: "zzz",
          limit: LIMIT,
          kinds: [],
          packageId: cabin,
        });

        expect(pathnamesOf(inPackage)).toStrictEqual([
          "Assets/Cabin/roof.fbx",
          "Assets/Cabin/wall.png",
          "Assets/Cabin/door.fbx",
        ]);

        const ofKind = yield* search({
          query: "zzz",
          limit: LIMIT,
          kinds: ["model"],
          packageId: EVERYWHERE,
        });

        expect(pathnamesOf(ofKind)).toStrictEqual([
          "Assets/Cabin/roof.fbx",
          "Assets/Cabin/door.fbx",
        ]);
      }),
    );
  },
);

layer(indexInTemporaryFolder, { excludeTestServices: true })(
  "search in a scope with better name matches outside it",
  (it) => {
    it.effect(
      "パッケージの外に名前の合うアセットが 200 個を超えてあっても、中のアセットを返す",
      () =>
        Effect.gen(function* findsByName() {
          const cabin = yield* seedNames;
          const found = yield* search({
            query: "needle",
            limit: LIMIT,
            kinds: [],
            packageId: cabin,
          });

          expect(pathnamesOf(found)).toStrictEqual(["Assets/Cabin/Textures/needle.png"]);
        }),
    );
  },
);

layer(indexInTemporaryFolder, { excludeTestServices: true })("search without a scope", (it) => {
  it.effect("範囲を絞らない検索は、範囲の絞り込みを直す前と同じアセットを同じ得点で返す", () =>
    Effect.gen(function* keepsRanking() {
      yield* seedMixed;
      const found = yield* search({
        query: "cube",
        limit: MOST,
        kinds: [],
        packageId: EVERYWHERE,
      });
      const ranked = pipe(
        found,
        Array.map(({ assetId, score }) => `${assetId.toString()} ${score.toString()}`),
      );

      expect(ranked).toHaveLength(MOST);
      expect(ranked).toMatchSnapshot();
    }),
  );
});
