import { afterAll, expect, it } from "@effect/vitest";
import { Effect, Option, String as Str } from "effect";

import { closeDatabase, seedCatalog, withCatalog } from "#/shared/db/index.test.support.ts";

import { listSongs } from "./songs.server.ts";

afterAll(() => Effect.runPromise(closeDatabase));

const KEYWORD_LIMIT = 100;

const LONGEST_KEYWORD = Str.repeat(KEYWORD_LIMIT)("あ");

it.effect("上限の 100 文字の語でも D1 に断られずに探す", () =>
  Effect.gen(function* searchesLongestKeyword() {
    yield* seedCatalog;
    const found = yield* listSongs(Option.some(LONGEST_KEYWORD));
    expect(found).toStrictEqual([]);
  }).pipe(withCatalog),
);

const SONGS_USED_TWICE = 2;

it.effect("語の一部に当たる曲を返す", () =>
  Effect.gen(function* searchesPartOfTitle() {
    yield* seedCatalog;
    const found = yield* listSongs(Option.some("二本"));
    expect(found).toHaveLength(SONGS_USED_TWICE);
  }).pipe(withCatalog),
);
