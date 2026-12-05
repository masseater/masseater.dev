import { expect, it } from "@effect/vitest";
import { eq } from "drizzle-orm";
import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { seedCatalog, withCatalog } from "#/shared/db/index.test.support.ts";
import { video } from "#/shared/db/index.ts";

import { listPeople } from "./people.server.ts";

const KEYWORD_LIMIT = 100;

const LONGEST_KEYWORD = Str.repeat(KEYWORD_LIMIT)("あ");

it.effect("上限の 100 文字の語でも D1 に断られずに探す", () =>
  Effect.gen(function* searchesLongestKeyword() {
    yield* seedCatalog;
    const found = yield* listPeople(Option.some(LONGEST_KEYWORD));

    expect(found).toStrictEqual([]);
  }).pipe(withCatalog),
);

const creditsOf = (
  people: readonly Readonly<{ name: string; creditCount: number }>[],
): readonly Readonly<{ name: string; credits: number }>[] =>
  pipe(
    people,
    Arr.map((found) => ({ name: found.name, credits: found.creditCount })),
  );

it.effect("担当の数を多い順に返し、動画を消すとその分だけ減る", () =>
  Effect.gen(function* countsCredits() {
    const { videos } = yield* seedCatalog;
    const seeded = yield* listPeople(Option.none());
    yield* fromCatalog((db) => db.delete(video).where(eq(video.id, videos.longLater)));
    const afterDelete = yield* listPeople(Option.none());

    expect(creditsOf(seeded)).toStrictEqual([
      { name: "a 二つの人", credits: 2 },
      { name: "b 二つの人", credits: 2 },
      { name: "一つだけの人", credits: 1 },
      { name: "担当の無い人", credits: 0 },
    ]);
    expect(creditsOf(afterDelete)).toStrictEqual([
      { name: "a 二つの人", credits: 0 },
      { name: "b 二つの人", credits: 0 },
      { name: "一つだけの人", credits: 0 },
      { name: "担当の無い人", credits: 0 },
    ]);
  }).pipe(withCatalog),
);
