import { afterAll, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Number as Num, Option, Order, pipe, Struct } from "effect";

import { listPeople } from "#/entities/person/@x/catalog.ts";
import { listSongs } from "#/entities/song/@x/catalog.ts";
import { listVideos } from "#/entities/video/@x/catalog.ts";
import { closeDatabase, withCatalog } from "#/shared/db/index.test.support.ts";

import { rankPeople, rankSongs, rankVideos } from "./ranking.server.ts";
import { seedCatalog, thumbnailOf } from "./ranking.test.support.ts";

afterAll(() => Effect.runPromise(closeDatabase));

const NO_PARTS = 0;

const TOP_TWO = 2;

const TOP_THREE = 3;

const MORE_THAN_ALL = 10;

const ONCE = 1;

const TWICE = 2;

const THREE_PARTS = 3;

const byPartCount = Order.flip(
  Order.mapInput(Num.Order, (found: Readonly<{ partCount: number }>) => found.partCount),
);

it.effect("曲の順位は使った動画の本数の多い順に、指定した件数だけを返す", () =>
  Effect.gen(function* ranksSongs() {
    const { songs } = yield* seedCatalog;
    const ranking = yield* rankSongs(TOP_THREE);
    const all = yield* rankSongs(MORE_THAN_ALL);
    const listed = yield* listSongs(Option.none());
    const everything = pipe(listed, Arr.map(Struct.pick(["id", "title", "useCount"])));
    expect(ranking).toStrictEqual([
      { id: songs.twiceEarlier, title: "あ 二本で使う曲", useCount: TWICE },
      { id: songs.twiceLater, title: "い 二本で使う曲", useCount: TWICE },
      { id: songs.once, title: "ん 一度だけの曲", useCount: ONCE },
    ]);
    expect(ranking).toStrictEqual(Arr.take(everything, TOP_THREE));
    expect(all).toStrictEqual(everything);
  }).pipe(withCatalog),
);

it.effect("動画の順位はパートのある動画だけを、パートの多い順に指定した件数だけ返す", () =>
  Effect.gen(function* ranksVideos() {
    const { videos } = yield* seedCatalog;
    const top = yield* rankVideos(TOP_TWO);
    const all = yield* rankVideos(TOP_THREE);
    const everything = yield* listVideos({});
    const featured = pipe(
      everything,
      Arr.filter((found) => found.partCount > NO_PARTS),
      (found) => Arr.sort(found, byPartCount),
      Arr.map(Struct.pick(["id", "title", "kind", "thumbnailUrl", "partCount"])),
    );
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
    expect(top).toStrictEqual(Arr.take(featured, TOP_TWO));
    expect(all).toStrictEqual(featured);
  }).pipe(withCatalog),
);

it.effect("担当者の順位は担当したパートの多い順に、指定した件数だけを返す", () =>
  Effect.gen(function* ranksPeople() {
    const { people } = yield* seedCatalog;
    const ranking = yield* rankPeople(TOP_THREE);
    const all = yield* rankPeople(MORE_THAN_ALL);
    const everything = yield* listPeople(Option.none());
    expect(ranking).toStrictEqual([
      { id: people.doubleEarlier, name: "a 二つの人", creditCount: TWICE },
      { id: people.doubleLater, name: "b 二つの人", creditCount: TWICE },
      { id: people.single, name: "一つだけの人", creditCount: ONCE },
    ]);
    expect(ranking).toStrictEqual(Arr.take(everything, TOP_THREE));
    expect(all).toStrictEqual(everything);
  }).pipe(withCatalog),
);
