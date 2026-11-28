import { afterAll, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import {
  closeDatabase,
  seedCatalog,
  thumbnailOf,
  withCatalog,
} from "#/shared/db/index.test.support.ts";

import { rankPeople, rankSongs, rankVideos } from "./ranking.server.ts";

afterAll(() => Effect.runPromise(closeDatabase));

const TOP_TWO = 2;

const TOP_THREE = 3;

const ONCE = 1;

const TWICE = 2;

const THREE_PARTS = 3;

it.effect("曲の順位は使った動画の本数の多い順に、指定した件数だけを返す", () =>
  Effect.gen(function* ranksSongs() {
    const { songs } = yield* seedCatalog;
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
    const { videos } = yield* seedCatalog;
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

it.effect("担当者の順位は担当したパートの多い順に、指定した件数だけを返す", () =>
  Effect.gen(function* ranksPeople() {
    const { people } = yield* seedCatalog;
    const ranking = yield* rankPeople(TOP_THREE);
    expect(ranking).toStrictEqual([
      { id: people.doubleEarlier, name: "a 二つの人", creditCount: TWICE },
      { id: people.doubleLater, name: "b 二つの人", creditCount: TWICE },
      { id: people.single, name: "一つだけの人", creditCount: ONCE },
    ]);
  }).pipe(withCatalog),
);
