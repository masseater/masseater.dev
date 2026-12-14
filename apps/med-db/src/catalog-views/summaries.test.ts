import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, pipe } from "effect";

import { catalogOf } from "#/catalog/index.ts";
import type { CatalogFiles } from "#/catalog/index.ts";

import { SEED_ID } from "./seed.test.fixture.ts";
import { personSummaries, songSummaries, videoSummaries } from "./summaries.ts";

const song = (id: number, title: string): CatalogFiles["songs"][number] => ({
  id,
  title,
  artist: "作者",
});

const songs = {
  unused: SEED_ID.first,
  once: SEED_ID.second,
  twiceLater: SEED_ID.third,
  twiceEarlier: SEED_ID.fourth,
} as const;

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

/** @hime5 med-db.summaries.test.credited */
const credited = [
  { person: people.doubleLater, role: "audio" },
  { person: people.doubleEarlier, role: "video" },
] as const;

/** @hime5 med-db.summaries.test.seed-files */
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

/** @hime5 med-db.summaries.test.catalog */
const catalog = catalogOf(seedFiles);

describe("一覧の集計", () => {
  it("担当者は担当の多い順、同じ数なら名前の順に並ぶ", () => {
    expect(
      pipe(
        personSummaries(catalog),
        Arr.map(({ name, creditCount }) => ({ name, creditCount })),
      ),
    ).toStrictEqual([
      { name: "a 二つの人", creditCount: 2 },
      { name: "b 二つの人", creditCount: 2 },
      { name: "一つだけの人", creditCount: 1 },
      { name: "担当の無い人", creditCount: 0 },
    ]);
  });

  it("曲は使った動画の本数を数え、同じ動画で二度使っても一本と数える", () => {
    expect(
      pipe(
        songSummaries(catalog),
        Arr.map(({ title, useCount }) => ({ title, useCount })),
      ),
    ).toStrictEqual([
      { title: "あ 二本で使う曲", useCount: 2 },
      { title: "い 二本で使う曲", useCount: 2 },
      { title: "ん 一度だけの曲", useCount: 1 },
      { title: "使われない曲", useCount: 0 },
    ]);
  });

  it("メドレーは題名の順に並び、パートの数を持つ", () => {
    expect(
      pipe(
        videoSummaries(catalog),
        Arr.map(({ title, partCount }) => ({ title, partCount })),
      ),
    ).toStrictEqual([
      { title: "あ 長いメドレー", partCount: 3 },
      { title: "ん 長いメドレー", partCount: 3 },
      { title: "パートの無い動画", partCount: 0 },
      { title: "短いメドレー", partCount: 1 },
    ]);
  });
});
