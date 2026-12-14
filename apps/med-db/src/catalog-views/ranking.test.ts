import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { CatalogData } from "#/catalog/index.server.ts";
import type { CatalogFiles } from "#/catalog/index.ts";
import { catalogOf } from "#/catalog/index.ts";

import { rankSongs, rankVideos } from "./ranking.server.ts";
import { SEED_ID } from "./seed.test.fixture.ts";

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

const thumbnailOf = (title: string): string => `https://example.com/thumbnail/${title}.jpg`;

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

const song = (id: number, title: string): CatalogFiles["songs"][number] => ({
  id,
  title,
  artist: "作者",
});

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

/** @hime5 med-db.ranking.test.credited */
const credited = [
  { person: people.doubleLater, role: "audio" },
  { person: people.doubleEarlier, role: "video" },
] as const;

/** @hime5 med-db.ranking.test.seed-files */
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

const withCatalog = withFiles(seedFiles);

/** @hime5 med-db.ranking.test.top-two */
const TOP_TWO = 2;

/** @hime5 med-db.ranking.test.top-three */
const TOP_THREE = 3;

/** @hime5 med-db.ranking.test.once */
const ONCE = 1;

/** @hime5 med-db.ranking.test.twice */
const TWICE = 2;

/** @hime5 med-db.ranking.test.three-parts */
const THREE_PARTS = 3;

it.effect("曲の順位は使った動画の本数の多い順に、指定した件数だけを返す", () =>
  Effect.gen(function* ranksSongs() {
    const ranking = yield* rankSongs(TOP_THREE);

    expect(ranking).toStrictEqual([
      { id: songs.twiceEarlier, title: "あ 二本で使う曲", useCount: TWICE },
      { id: songs.twiceLater, title: "い 二本で使う曲", useCount: TWICE },
      { id: songs.once, title: "ん 一度だけの曲", useCount: ONCE },
    ]);
  }).pipe(withCatalog),
);

it.effect("動画の順位はパートのある動画だけを、パートの多い順に指定した件数だけ返す", () =>
  Effect.gen(function* ranksVideos() {
    const top = yield* rankVideos(TOP_TWO);

    expect(top).toStrictEqual([
      {
        id: videos.longEarlier,
        title: "あ 長いメドレー",
        kind: "medley",
        thumbnailUrl: thumbnailOf("あ 長いメドレー"),
        partCount: THREE_PARTS,
      },
      {
        id: videos.longLater,
        title: "ん 長いメドレー",
        kind: "medley",
        thumbnailUrl: thumbnailOf("ん 長いメドレー"),
        partCount: THREE_PARTS,
      },
    ]);
  }).pipe(withCatalog),
);
