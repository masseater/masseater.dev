import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { readSheet } from "./song-sheet.ts";

const WORKS = pipe(
  [
    "No.,略称,名称,動画ID(元動画),曲数",
    "1,甲,甲メドレー,sm100,2",
    '2,乙,乙メドレー,"sm200\n(sm201)",1',
    '3,丙,丙の連作,"sm300\nsm301",1',
    "4,丁,丁のライブ,配信のみ,1",
    "5,戊,戊メドレー,https://www.youtube.com/watch?v=abcdefghijk,1",
  ],
  Arr.join("\n"),
);

const SONGS = pipe(
  [
    "総収録数：4曲,,,",
    "曲名,出典元,使用した作品,備考欄",
    "あ(2),,,",
    "曲 A (Mix),ゲーム『A』BGM / 作者,甲、乙,",
    '"曲 ""B""",アニメ『B』OP,甲,',
    "曲 C,,丙、丁,",
    "曲 D,出典 D,戊,",
  ],
  Arr.join("\n"),
);

const ONE = 1;
const TWO = 2;

it.effect("略称の表と曲の一覧をつなぎ、見出し行と複数動画の作品を除く", () =>
  Effect.gen(function* joinsTables() {
    const { works, titleCounts } = yield* readSheet(WORKS, SONGS);

    expect(
      pipe(
        works,
        Arr.map(({ abbreviation, videoKey }) => [abbreviation, videoKey]),
      ),
    ).toStrictEqual([
      ["甲", "sm100"],
      ["乙", "sm200"],
      ["戊", "abcdefghijk"],
    ]);
    expect(
      pipe(
        works,
        Arr.map(({ songs }) =>
          pipe(
            songs,
            Arr.map(({ title }) => title),
          ),
        ),
      ),
    ).toStrictEqual([["曲 A (Mix)", '曲 "B"'], ["曲 A (Mix)"], ["曲 D"]]);
    expect(
      pipe(
        works,
        Arr.map(({ declaredCount }) => declaredCount),
      ),
    ).toStrictEqual([Option.some(TWO), Option.some(ONE), Option.some(ONE)]);
    expect(titleCounts["曲 C"]).toBe(ONE);
  }),
);
