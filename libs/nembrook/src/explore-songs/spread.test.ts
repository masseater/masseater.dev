import { Array as Arr, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { apart } from "./apart.ts";
import { spread } from "./spread.ts";

/** @hime5 nembrook.explore-songs.spread.pick */
interface Pick {
  readonly name: string;
  readonly place: string;
  readonly score: number;
}

/** @hime5 nembrook.spread.test.picks */
const PICKS: readonly Pick[] = [
  { name: "best", place: "chorus", score: 3 },
  { name: "twin", place: "chorus", score: 2.9 },
  { name: "other", place: "verse", score: 2.8 },
];

/** @hime5 nembrook.spread.test.limit */
const LIMIT = 2;

const names = (picks: readonly Pick[]): readonly string[] =>
  pipe(
    picks,
    Arr.map((pick) => pick.name),
  );

describe("ranked candidates", () => {
  it("moves a candidate down when its place was already used", () => {
    const placed = pipe(
      PICKS,
      spread((pick) => [pick.place]),
    );

    expect(names(placed)).toStrictEqual(["best", "other", "twin"]);
  });

  it("keeps one candidate of those that sit close together", () => {
    const kept = pipe(
      PICKS,
      apart<Pick>({ limit: LIMIT, close: (other, pick) => other.place === pick.place }),
    );

    expect(names(kept)).toStrictEqual(["best", "other"]);
  });
});
