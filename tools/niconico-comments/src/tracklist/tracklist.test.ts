import { expect, it } from "@effect/vitest";
import { Array as Arr, pipe } from "effect";

import { candidatesOf } from "./tracklist.ts";
import type { NicoComment } from "./tracklist.ts";

/** @hime5 niconico-comments.tracklist.test.first */
const FIRST = 1;

/** @hime5 niconico-comments.tracklist.test.second */
const SECOND = 2;

/** @hime5 niconico-comments.tracklist.test.timestamps */
const TIMESTAMPS = 4;

/** @hime5 niconico-comments.tracklist.test.none */
const NONE = 0;

const comment = (no: number, body: string): NicoComment => ({ no, vposMs: no * FIRST, body });

it("時刻が4つ以上並ぶコメントだけを曲目の候補にする", () => {
  const found = candidatesOf([
    comment(FIRST, "0:00 曲A\n1:10 曲B\n2:20 曲C\n1:02:03 曲D"),
    comment(SECOND, "ここ好き 1:30 から"),
  ]);

  expect(
    pipe(
      found,
      Arr.map(({ no, stamps }) => [no, stamps]),
    ),
  ).toStrictEqual([[FIRST, TIMESTAMPS]]);
});

it("比率や小数は時刻に数えない", () => {
  expect(candidatesOf([comment(FIRST, "16:9 4:3 1.5:2.5 3:2 21:9")])).toHaveLength(NONE);
});
