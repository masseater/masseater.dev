import { expect, it } from "@effect/vitest";
import { Option } from "effect";

import { songFacts } from "./song-facts.ts";

/** @hime5 med-db.song-facts.test.none */
const none = { artist: Option.none(), genre: Option.none(), facts: [] } as const;

const noted = (note: string): Option.Option<string> => Option.some(note);

it("出典の 1 行を種類・作品・区分・作者に分ける", () => {
  expect(
    songFacts({ ...none, note: noted("出典: ゲーム『ポケットモンスター 赤・緑』BGM / 増田順一") }),
  ).toStrictEqual([
    { name: "出典の種類", value: "ゲーム" },
    { name: "作品", value: "ポケットモンスター 赤・緑" },
    { name: "区分", value: "BGM" },
    { name: "作者", value: "増田順一" },
  ]);
});

it("作品の括弧がない出典は 1 項目にし、作者の区切りの前までを出典にする", () => {
  expect(songFacts({ ...none, note: noted("出典: 初音ミクオリジナル曲 / うたたP") })).toStrictEqual(
    [
      { name: "出典", value: "初音ミクオリジナル曲" },
      { name: "作者", value: "うたたP" },
    ],
  );
});

it("2 行目以降は備考にまとめる", () => {
  expect(
    songFacts({ ...none, note: noted("出典: Xオリジナル楽曲\n (参照：捕鯨柔和論)") }),
  ).toStrictEqual([
    { name: "出典", value: "Xオリジナル楽曲" },
    { name: "備考", value: "(参照：捕鯨柔和論)" },
  ]);
});

it("出典で始まらないメモは備考にそのまま入れる", () => {
  expect(songFacts({ ...none, note: noted("自由なメモ") })).toStrictEqual([
    { name: "備考", value: "自由なメモ" },
  ]);
});

it("あとから足した項目は同じ名前を上書きし、新しい名前は末尾に足す", () => {
  expect(
    songFacts({
      artist: Option.some("歌手"),
      genre: Option.none(),
      note: noted("出典: アニメ『作品』OP / 作者A"),
      facts: [
        { name: "作者", value: "作者B" },
        { name: "リミキサー", value: "誰か" },
      ],
    }),
  ).toStrictEqual([
    { name: "アーティスト", value: "歌手" },
    { name: "出典の種類", value: "アニメ" },
    { name: "作品", value: "作品" },
    { name: "区分", value: "OP" },
    { name: "作者", value: "作者B" },
    { name: "リミキサー", value: "誰か" },
  ]);
});
