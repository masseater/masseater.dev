import { Effect } from "effect";

import { catalogOf } from "#/shared/catalog/model/catalog.ts";
import type { CatalogFiles } from "#/shared/catalog/model/files.ts";

import { CatalogData } from "./catalog.server.ts";

/** @hime5 med-db.seed.test.support.songs */
const songs = { unused: 1, once: 2, twiceLater: 3, twiceEarlier: 4 } as const;

/** @hime5 med-db.seed.test.support.videos */
const videos = { empty: 1, short: 2, longLater: 3, longEarlier: 4 } as const;

/** @hime5 med-db.seed.test.support.people */
const people = { idle: 1, single: 2, doubleLater: 3, doubleEarlier: 4 } as const;

export const thumbnailOf = (title: string): string => `https://example.com/thumbnail/${title}.jpg`;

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

/** @hime5 med-db.seed.test.support.credited */
const credited = [
  { person: people.doubleLater, role: "audio" },
  { person: people.doubleEarlier, role: "video" },
] as const;

/** @hime5 med-db.seed.test.support.seed-files */
export const seedFiles: CatalogFiles = {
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

/** @hime5 med-db.seed.test.support.seed-catalog */
export const seedCatalog = Effect.succeed({ songs, videos, people });

export const withFiles =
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

export const withCatalog = withFiles(seedFiles);
