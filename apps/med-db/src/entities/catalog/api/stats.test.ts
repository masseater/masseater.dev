import { expect, it } from "@effect/vitest";
import { eq } from "drizzle-orm";
import { Effect } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { seedCatalog, withCatalog } from "#/shared/db/index.test.support.ts";
import { video } from "#/shared/db/index.ts";

import { rankSongs } from "./ranking.server.ts";
import { getStats } from "./stats.server.ts";

const EVERY_SONG = 10;

it.effect("件数は登録した行の数を返す", () =>
  Effect.gen(function* countsRows() {
    yield* seedCatalog;
    const stats = yield* getStats;

    expect(stats).toStrictEqual({ songs: 4, videos: 4, parts: 7, people: 4 });
  }).pipe(withCatalog),
);

it.effect("動画を消すと件数と曲の順位がそのパートの分だけ減る", () =>
  Effect.gen(function* followsDeletes() {
    const { songs, videos } = yield* seedCatalog;
    yield* fromCatalog((db) => db.delete(video).where(eq(video.id, videos.longLater)));
    const stats = yield* getStats;
    const ranking = yield* rankSongs(EVERY_SONG);

    expect(stats).toStrictEqual({ songs: 4, videos: 3, parts: 4, people: 4 });
    expect(ranking).toStrictEqual([
      { id: songs.twiceEarlier, title: "あ 二本で使う曲", useCount: 1 },
      { id: songs.twiceLater, title: "い 二本で使う曲", useCount: 1 },
      { id: songs.once, title: "ん 一度だけの曲", useCount: 1 },
    ]);
  }).pipe(withCatalog),
);
