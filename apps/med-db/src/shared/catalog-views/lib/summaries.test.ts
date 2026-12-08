import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, pipe } from "effect";

import { seedFiles } from "#/shared/catalog/index.test.support.ts";
import { catalogOf } from "#/shared/catalog/index.ts";

import { personSummaries, songSummaries, videoSummaries } from "./summaries.ts";

/** @hime5 med-db.summaries.test.catalog */
const catalog = catalogOf(seedFiles);

describe("一覧の集計", () => {
  it("担当者は担当の多い順、同じ数なら名前の順に並ぶ", () => {
    expect(
      pipe(
        personSummaries(catalog),
        Arr.map(({ name, creditCount }) => ({ name, creditCount })),
      ),
    ).toStrictEqual([
      { name: "a 二つの人", creditCount: 2 },
      { name: "b 二つの人", creditCount: 2 },
      { name: "一つだけの人", creditCount: 1 },
      { name: "担当の無い人", creditCount: 0 },
    ]);
  });

  it("曲は使った動画の本数を数え、同じ動画で二度使っても一本と数える", () => {
    expect(
      pipe(
        songSummaries(catalog),
        Arr.map(({ title, useCount }) => ({ title, useCount })),
      ),
    ).toStrictEqual([
      { title: "あ 二本で使う曲", useCount: 2 },
      { title: "い 二本で使う曲", useCount: 2 },
      { title: "ん 一度だけの曲", useCount: 1 },
      { title: "使われない曲", useCount: 0 },
    ]);
  });

  it("メドレーは題名の順に並び、パートの数を持つ", () => {
    expect(
      pipe(
        videoSummaries(catalog),
        Arr.map(({ title, partCount }) => ({ title, partCount })),
      ),
    ).toStrictEqual([
      { title: "あ 長いメドレー", partCount: 3 },
      { title: "ん 長いメドレー", partCount: 3 },
      { title: "パートの無い動画", partCount: 0 },
      { title: "短いメドレー", partCount: 1 },
    ]);
  });
});
