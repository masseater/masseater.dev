import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import { CatalogData } from "#/catalog/index.server.ts";
import type { CatalogFiles } from "#/catalog/index.ts";
import { catalogOf } from "#/catalog/index.ts";

import { rankSongs } from "./ranking.server.ts";
import { SEED_ID } from "./seed.test.fixture.ts";
import { getStats } from "./stats.server.ts";

const songs = {
  unused: SEED_ID.first,
  once: SEED_ID.second,
  twiceLater: SEED_ID.third,
  twiceEarlier: SEED_ID.fourth,
} as const;

const videos = {
  empty: SEED_ID.first,
  short: SEED_ID.second,
  longLater: SEED_ID.third,
  longEarlier: SEED_ID.fourth,
} as const;

const people = {
  idle: SEED_ID.first,
  single: SEED_ID.second,
  doubleLater: SEED_ID.third,
  doubleEarlier: SEED_ID.fourth,
} as const;

const song = (id: number, title: string): CatalogFiles["songs"][number] => ({
  id,
  title,
  artist: "作者",
});

const thumbnailOf = (title: string): string => `https://example.com/thumbnail/${title}.jpg`;

const video = (
  id: number,
  title: string,
  parts: NonNullable<CatalogFiles["videos"][number]["parts"]>,
): CatalogFiles["videos"][number] => ({
  id,
  title,
  kind: "medley",
  url: `https://example.com/watch/${title}`,
  uploader: "投稿者",
  thumbnailUrl: thumbnailOf(title),
  parts,
});

/** @hime5 med-db.stats.test.credited */
const credited = [
  { person: people.doubleLater, role: "audio" },
  { person: people.doubleEarlier, role: "video" },
] as const;

/** @hime5 med-db.stats.test.seed-files */
const seedFiles: CatalogFiles = {
  songs: [
    song(songs.unused, "使われない曲"),
    song(songs.once, "ん 一度だけの曲"),
    song(songs.twiceLater, "い 二本で使う曲"),
    song(songs.twiceEarlier, "あ 二本で使う曲"),
  ],
  videos: [
    video(videos.empty, "パートの無い動画", []),
    video(videos.short, "短いメドレー", [{ song: songs.once }]),
    video(videos.longLater, "ん 長いメドレー", [
      {
        song: songs.twiceLater,
        staff: [...credited, { person: people.single, role: "other" }],
      },
      { song: songs.twiceLater, staff: credited },
      { song: songs.twiceEarlier },
    ]),
    video(videos.longEarlier, "あ 長いメドレー", [
      { song: songs.twiceEarlier },
      { song: songs.twiceLater },
      { song: songs.twiceEarlier },
    ]),
  ],
  people: [
    { id: people.idle, name: "担当の無い人" },
    { id: people.single, name: "一つだけの人" },
    { id: people.doubleLater, name: "b 二つの人" },
    { id: people.doubleEarlier, name: "a 二つの人" },
  ],
};

const withFiles =
  (files: CatalogFiles) =>
  <Found, Failure>(
    effect: Effect.Effect<Found, Failure, CatalogData>,
  ): Effect.Effect<Found, Failure> =>
    effect.pipe(
      Effect.provideService(
        CatalogData,
        Effect.sync(() => catalogOf(files)),
      ),
    );

const withCatalog = withFiles(seedFiles);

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
    const stats = yield* getStats;

    expect(stats).toStrictEqual({ songs: 4, videos: 4, parts: 7, people: 4 });
  }).pipe(withCatalog),
);

it.effect("動画を消すと件数と曲の順位がそのパートの分だけ減る", () =>
  Effect.gen(function* followsDeletes() {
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
