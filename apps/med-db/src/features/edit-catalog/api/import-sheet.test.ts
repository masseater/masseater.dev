import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";
import { resetDatabase, withCatalog } from "#/shared/db/index.test.support.ts";
import { part, song, video } from "#/shared/db/index.ts";

import { SongSheetSource, importSheetParts } from "./import-sheet.server.ts";

const WORKS = pipe(
  [
    "No.,略称,名称,動画ID(元動画),曲数",
    "1,甲,甲メドレー,sm100,3",
    "2,乙,乙メドレー,sm200,2",
    "3,丙,丙メドレー,sm300,1",
  ],
  Arr.join("\n"),
);

const SONGS = pipe(
  [
    "総収録数：4曲,,,",
    "曲名,出典元,使用した作品,備考欄",
    "曲 A,ゲーム『A』BGM,甲、乙,",
    "曲 A,カバー曲 / 誰か,甲,",
    "曲 B,アニメ『B』OP,甲、乙、丙,",
  ],
  Arr.join("\n"),
);

const ALL = 10;
const ONE_VIDEO = 1;
const FIRST = 1;
const SECOND = 2;
const THIRD = 3;
const NONE = 0;
const HAND_MADE_SONG = 10;
type Imported = Readonly<{
  imported: readonly Readonly<{ videoId: string; parts: number }>[];
  remaining: number;
}>;

const SOURCE = { read: Effect.succeed({ works: WORKS, songs: SONGS }) };

type Row = Readonly<{
  position: number;
  song: Readonly<{ title: string; note: string | null }> | null;
}>;

const described = ({ position, song: found }: Row): readonly unknown[] =>
  Option.match(Option.fromNullOr(found), {
    onNone: () => [position],
    onSome: ({ title, note }) => [position, title, note],
  });

const seed = Effect.gen(function* seeds() {
  yield* resetDatabase;
  yield* fromCatalog((db) =>
    db.insert(video).values([
      {
        id: FIRST,
        title: "甲",
        url: "https://www.nicovideo.jp/watch/sm100",
        videoId: "sm100",
        note: "元のメモ",
      },
      { id: SECOND, title: "乙", url: "https://www.nicovideo.jp/watch/sm200", videoId: "sm200" },
      { id: THIRD, title: "丙", url: "https://www.nicovideo.jp/watch/sm300", videoId: "sm300" },
    ]),
  );
  yield* fromCatalog((db) =>
    db
      .insert(song)
      .values({ id: HAND_MADE_SONG, title: "曲 B", note: "出典: 手で入れた別の書き方" }),
  );
  yield* fromCatalog((db) =>
    db.insert(part).values({ videoId: THIRD, position: FIRST, songId: HAND_MADE_SONG }),
  );
});

const imported = (limit: number): Effect.Effect<Imported, never, CatalogDb> =>
  importSheetParts(limit).pipe(Effect.provideService(SongSheetSource, SOURCE), Effect.orDie);

it.effect("曲を動画ごとに登録し、出典の違う同名曲は別の曲にする", () =>
  Effect.gen(function* fillsParts() {
    yield* seed;
    const result = yield* imported(ALL);
    expect(result.remaining).toBe(NONE);
    expect(
      pipe(
        result.imported,
        Arr.map(({ videoId, parts }) => [videoId, parts]),
      ),
    ).toStrictEqual([
      ["sm100", THIRD],
      ["sm200", SECOND],
    ]);
    const rows = yield* fromCatalog((db) =>
      db.query.part.findMany({
        where: { videoId: FIRST },
        with: { song: true },
        orderBy: { position: "asc" },
      }),
    );
    expect(pipe(rows, Arr.map(described))).toStrictEqual([
      [FIRST, "曲 A", "出典: ゲーム『A』BGM"],
      [SECOND, "曲 A", "出典: カバー曲 / 誰か"],
      [THIRD, "曲 B", "出典: 手で入れた別の書き方"],
    ]);
    const first = yield* fromCatalog((db) => db.query.video.findFirst({ where: { id: FIRST } }));
    const note = pipe(
      Option.fromUndefinedOr(first),
      Option.flatMap(({ note: text }) => Option.fromNullOr(text)),
      Option.exists(Str.startsWith("元のメモ\n曲リスト出典")),
    );
    expect(note).toBe(true);
  }).pipe(withCatalog),
);

it.effect("件数を分けて何度でも呼べる", () =>
  Effect.gen(function* isRepeatable() {
    yield* seed;
    const first = yield* imported(ONE_VIDEO);
    expect(first.imported).toHaveLength(ONE_VIDEO);
    expect(first.remaining).toBe(ONE_VIDEO);
    const rest = yield* imported(ALL);
    expect(rest.remaining).toBe(NONE);
    const again = yield* imported(ALL);
    expect(again.imported).toStrictEqual([]);
  }).pipe(withCatalog),
);

it.effect("パートのある動画には触らず、同じ曲を二重に作らない", () =>
  Effect.gen(function* keepsExisting() {
    yield* seed;
    yield* imported(ALL);
    const kept = yield* fromCatalog((db) => db.query.part.findMany({ where: { videoId: THIRD } }));
    expect(kept).toHaveLength(ONE_VIDEO);
    const songs = yield* fromCatalog((db) => db.query.song.findMany({ where: { title: "曲 B" } }));
    expect(songs).toHaveLength(ONE_VIDEO);
  }).pipe(withCatalog),
);
