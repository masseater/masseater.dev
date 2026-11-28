import { afterAll, expect, it } from "@effect/vitest";
import { eq } from "drizzle-orm";
import { Effect } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";
import {
  closeDatabase,
  resetDatabase,
  whileRejecting,
  withCatalog,
} from "#/shared/db/index.test.support.ts";
import { part, song, songAlias, video } from "#/shared/db/index.ts";

import { mergeSongs } from "./song-write.server.ts";

afterAll(() => Effect.runPromise(closeDatabase));

const SONG_MISSING = "song not found";

const SAME_SONG = "keep and remove must differ";

const FIRST = 1;

const SECOND = 2;

const THIRD = 3;

const UNKNOWN_SONG_ID = 999_999;

const SOURCE_TITLE = "消す曲";

const TARGET_TITLE = "残す曲";

const mergeOf = ({
  sourceId,
  targetId,
}: Readonly<{ sourceId: number; targetId: number }>): ReturnType<typeof mergeSongs> =>
  mergeSongs({ entry: "song", keep: targetId, remove: sourceId });

const addSong = (title: string, alias: string): Effect.Effect<number, never, CatalogDb> =>
  fromCatalog((db) => db.insert(song).values({ title }).returning({ id: song.id }).get()).pipe(
    Effect.tap(({ id }) => fromCatalog((db) => db.insert(songAlias).values({ songId: id, alias }))),
    Effect.map(({ id }) => id),
  );

const seedSongs = Effect.gen(function* seedSongs() {
  yield* resetDatabase;
  const sourceId = yield* addSong(SOURCE_TITLE, "消す曲の別名");
  const targetId = yield* addSong(TARGET_TITLE, "残す曲の別名");
  const medley = yield* fromCatalog((db) =>
    db
      .insert(video)
      .values({ title: "テストメドレー", url: "https://example.com/watch/1" })
      .returning({ id: video.id })
      .get(),
  );
  yield* fromCatalog((db) =>
    db.insert(part).values([
      { videoId: medley.id, position: FIRST, songId: sourceId },
      { videoId: medley.id, position: SECOND, songId: sourceId },
      { videoId: medley.id, position: THIRD, songId: targetId },
    ]),
  );
  return { sourceId, targetId };
}).pipe(Effect.orDie);

const stored = Effect.all(
  {
    songs: fromCatalog((db) => db.select({ title: song.title }).from(song).orderBy(song.id)),
    aliases: fromCatalog((db) =>
      db
        .select({ title: song.title, alias: songAlias.alias })
        .from(songAlias)
        .innerJoin(song, eq(song.id, songAlias.songId))
        .orderBy(song.id, songAlias.alias),
    ),
    parts: fromCatalog((db) =>
      db
        .select({ position: part.position, title: song.title })
        .from(part)
        .leftJoin(song, eq(song.id, part.songId))
        .orderBy(part.position),
    ),
  },
  { concurrency: 1 },
);

const SEEDED = {
  songs: [{ title: SOURCE_TITLE }, { title: TARGET_TITLE }],
  aliases: [
    { title: SOURCE_TITLE, alias: "消す曲の別名" },
    { title: TARGET_TITLE, alias: "残す曲の別名" },
  ],
  parts: [
    { position: FIRST, title: SOURCE_TITLE },
    { position: SECOND, title: SOURCE_TITLE },
    { position: THIRD, title: TARGET_TITLE },
  ],
};

const MERGED = {
  songs: [{ title: TARGET_TITLE }],
  aliases: [
    { title: TARGET_TITLE, alias: "残す曲の別名" },
    { title: TARGET_TITLE, alias: SOURCE_TITLE },
    { title: TARGET_TITLE, alias: "消す曲の別名" },
  ],
  parts: [
    { position: FIRST, title: TARGET_TITLE },
    { position: SECOND, title: TARGET_TITLE },
    { position: THIRD, title: TARGET_TITLE },
  ],
};

it.effect("mergeSongs は消す側のパートと題名と別名を残す側へ移し、消す側を消す", () =>
  Effect.gen(function* movesEverything() {
    const ids = yield* seedSongs;
    const merged = yield* mergeOf(ids);
    expect(merged.id).toBe(ids.targetId);
    const after = yield* stored;
    expect(after).toStrictEqual(MERGED);
  }).pipe(withCatalog),
);

it.effect("mergeSongs は別名の追加を D1 が拒むと、パートを移さず元のまま残す", () =>
  Effect.gen(function* keepsPartsOnAliasFailure() {
    const ids = yield* seedSongs;
    yield* mergeOf(ids).pipe(whileRejecting({ event: "INSERT", table: "song_alias" }), Effect.flip);
    const after = yield* stored;
    expect(after).toStrictEqual(SEEDED);
  }).pipe(withCatalog),
);

it.effect("mergeSongs は消す側の削除を D1 が拒むと、パートも別名も元のまま残す", () =>
  Effect.gen(function* keepsEverythingOnDeleteFailure() {
    const ids = yield* seedSongs;
    yield* mergeOf(ids).pipe(whileRejecting({ event: "DELETE", table: "song" }), Effect.flip);
    const after = yield* stored;
    expect(after).toStrictEqual(SEEDED);
  }).pipe(withCatalog),
);

it.effect("mergeSongs は同じ曲どうしや無い曲を指すと失敗し、何も書き換えない", () =>
  Effect.gen(function* rejectsBadInput() {
    const ids = yield* seedSongs;
    const same = yield* mergeOf({ sourceId: ids.targetId, targetId: ids.targetId }).pipe(
      Effect.flip,
    );
    const missing = yield* mergeOf({ sourceId: ids.sourceId, targetId: UNKNOWN_SONG_ID }).pipe(
      Effect.flip,
    );
    expect(same.message).toBe(SAME_SONG);
    expect(missing.message).toBe(SONG_MISSING);
    const after = yield* stored;
    expect(after).toStrictEqual(SEEDED);
  }).pipe(withCatalog),
);
