import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import { seedCatalog, withCatalog } from "#/shared/db/index.test.support.ts";

import { pickSongs, pickVideos } from "./pickup.server.ts";

const DRAWN = 2;

const SEEDED = 4;

const distinctIds = (rows: readonly Readonly<{ id: number }>[]): number =>
  pipe(
    rows,
    Arr.map(({ id }) => id),
    Arr.dedupe,
    Arr.length,
  );

it.effect("動画と曲を違うものから 2 つずつ引き、カードに要る項目を返す", () =>
  Effect.gen(function* drawsDistinctEntries() {
    yield* seedCatalog;
    const videos = yield* pickVideos(DRAWN);
    const songs = yield* pickSongs(DRAWN);

    expect(distinctIds(videos)).toBe(DRAWN);
    expect(distinctIds(songs)).toBe(DRAWN);
    expect(
      pipe(
        videos,
        Arr.map(({ uploader }) => uploader),
      ),
    ).toStrictEqual(["投稿者", "投稿者"]);
  }).pipe(withCatalog),
);

it.effect("登録数より多く頼んでも、あるだけを返す", () =>
  Effect.gen(function* drawsAtMostAll() {
    yield* seedCatalog;
    const songs = yield* pickSongs(SEEDED + DRAWN);

    expect(distinctIds(songs)).toBe(SEEDED);
  }).pipe(withCatalog),
);
