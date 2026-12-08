import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import {
  seedCatalog,
  seedFiles,
  withCatalog,
  withFiles,
} from "#/shared/catalog/index.test.support.ts";

import { rankSongs } from "./ranking.server.ts";
import { getStats } from "./stats.server.ts";

/** @hime5 med-db.stats.test.every-song */
const EVERY_SONG = 10;

/** @hime5 med-db.stats.test.long-later */
const LONG_LATER = 3;

const withoutLongLater = withFiles({
  ...seedFiles,
  videos: pipe(
    seedFiles.videos,
    Arr.filter(({ id }) => id !== LONG_LATER),
  ),
});

it.effect("件数は登録した行の数を返す", () =>
  Effect.gen(function* countsRows() {
    yield* seedCatalog;
    const stats = yield* getStats;

    expect(stats).toStrictEqual({ songs: 4, videos: 4, parts: 7, people: 4 });
  }).pipe(withCatalog),
);

it.effect("動画を消すと件数と曲の順位がそのパートの分だけ減る", () =>
  Effect.gen(function* followsDeletes() {
    const { songs } = yield* seedCatalog;
    const stats = yield* getStats;
    const ranking = yield* rankSongs(EVERY_SONG);

    expect(stats).toStrictEqual({ songs: 4, videos: 3, parts: 4, people: 4 });
    expect(ranking).toStrictEqual([
      { id: songs.twiceEarlier, title: "あ 二本で使う曲", useCount: 1 },
      { id: songs.twiceLater, title: "い 二本で使う曲", useCount: 1 },
      { id: songs.once, title: "ん 一度だけの曲", useCount: 1 },
    ]);
  }).pipe(withoutLongLater),
);
