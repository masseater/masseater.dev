import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";
import { resetDatabase, withCatalog } from "#/shared/db/index.test.support.ts";
import { partStaff, video } from "#/shared/db/index.ts";

import { SheetTableSource, importSheetTable } from "./import-table.server.ts";

const TABLE = pipe(
  [
    "動画,パート,曲",
    "甲,さん／しさん,曲 A",
    "乙,ごさん,曲 X",
    "甲,さん,曲 B",
    "甲,,",
    "甲,ろくさん,曲 C",
  ],
  Arr.join("\n"),
);

const SOURCE = SheetTableSource.of({ read: () => Effect.succeed(TABLE) });

const VIDEO_ROW = 1;
const ONE = 1;
const TWO = 2;
const THREE = 3;
const FOUR = 4;
const REQUEST = {
  sheetId: "sheet",
  videoId: "sm100",
  skipRows: 1,
  matchColumn: 0,
  matchValue: "甲",
  titleColumn: 2,
  staffColumn: 1,
  sourceNote: "https://docs.google.com/spreadsheets/d/sheet",
};

const titleOf = (found: Readonly<{ title: string }> | null): string =>
  pipe(
    Option.fromNullOr(found),
    Option.map(({ title }) => title),
    Option.getOrElse(() => ""),
  );

const seed = Effect.gen(function* seeds() {
  yield* resetDatabase;
  yield* fromCatalog((db) =>
    db.insert(video).values({
      id: VIDEO_ROW,
      title: "甲",
      url: "https://www.nicovideo.jp/watch/sm100",
      videoId: "sm100",
      note: "元のメモ",
    }),
  );
});

const run = (
  extra: Readonly<{ from?: number; limit?: number }>,
): Effect.Effect<unknown, never, CatalogDb> =>
  importSheetTable({ ...REQUEST, ...extra }).pipe(
    Effect.provideService(SheetTableSource, SOURCE),
    Effect.orDie,
  );

const written = fromCatalog((db) =>
  db.query.part.findMany({ with: { song: true }, orderBy: { position: "asc" } }),
).pipe(
  Effect.map((rows) =>
    pipe(
      rows,
      Arr.map(({ position, song: found }) => [position, titleOf(found)]),
    ),
  ),
);

it.effect("条件に合う行だけを、続きの呼び出しで足しながら順に書く", () =>
  Effect.gen(function* writesInChunks() {
    yield* seed;
    const first = yield* run({ limit: TWO });
    expect(first).toStrictEqual({ videoId: "sm100", total: THREE, written: TWO, next: TWO });
    const second = yield* run({ from: TWO, limit: TWO });
    expect(second).toStrictEqual({ videoId: "sm100", total: THREE, written: ONE });
    const rows = yield* written;
    expect(rows).toStrictEqual([
      [ONE, "曲 A"],
      [TWO, "曲 B"],
      [THREE, "曲 C"],
    ]);
  }).pipe(withCatalog),
);

it.effect("担当者は other で結び、出典は動画のメモに一度だけ書く", () =>
  Effect.gen(function* linksStaff() {
    yield* seed;
    yield* run({});
    const roles = yield* fromCatalog((db) => db.select({ role: partStaff.role }).from(partStaff));
    expect(roles).toHaveLength(FOUR);
    const noted = yield* fromCatalog((db) => db.select({ note: video.note }).from(video));
    expect(noted).toStrictEqual([
      { note: "元のメモ\n曲目・順序の出典: https://docs.google.com/spreadsheets/d/sheet" },
    ]);
  }).pipe(withCatalog),
);
