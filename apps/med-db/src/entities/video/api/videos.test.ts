import { afterAll, expect, it } from "@effect/vitest";
import { Effect, String as Str } from "effect";

import { closeDatabase, seedCatalog, withCatalog } from "#/shared/db/index.test.support.ts";

import { listVideos } from "./videos.server.ts";

afterAll(() => Effect.runPromise(closeDatabase));

const KEYWORD_LIMIT = 100;

const LONGEST_KEYWORD = Str.repeat(KEYWORD_LIMIT)("あ");

it.effect("上限の 100 文字の語でも D1 に断られずに探す", () =>
  Effect.gen(function* searchesLongestKeyword() {
    yield* seedCatalog;
    const found = yield* listVideos({ keyword: LONGEST_KEYWORD });
    expect(found).toStrictEqual([]);
  }).pipe(withCatalog),
);
