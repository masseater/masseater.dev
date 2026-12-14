import { Array as Arr, String as Str, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import type { SongData } from "#/song/index.ts";

import { arrange } from "./arrange.ts";
import type { Design } from "./design.ts";
import { BARS, ROOTS, SONG_KEYS } from "./medley.test.fixture.ts";
import { rollOf } from "./roll.ts";
import { TRACKS } from "./score.ts";

/** @hime5 nembrook.roll.test.one */
const ONE = 1;

const design = (): Design => ({
  bpm: 170,
  bars: BARS,
  blocks: [
    { layer: 0, song: "first", srcBar: 0, bars: 4, at: 0, shift: 0 },
    { layer: 0, song: "second", srcBar: 8, bars: 4, at: 4, shift: -2 },
    { layer: 1, song: "third", srcBar: 16, bars: 4, at: 2, shift: 3 },
  ],
});

const songs = (): ReadonlyMap<string, SongData> =>
  new Map(
    pipe(
      SONG_KEYS,
      Arr.map((key) => [key, tune({ key, root: ROOTS[key] })] as const),
    ),
  );

describe("the piano roll of a plan", () => {
  const { plan } = arrange(design(), songs());
  const roll = rollOf(plan);

  it("has a row set for every track and for the drums", () => {
    expect(
      pipe(
        roll,
        Arr.map((part) => part.name),
      ),
    ).toStrictEqual([...TRACKS, "Drums"]);
  });

  it("draws one rectangle for each note and each drum hit", () => {
    const drawn = pipe(
      roll,
      Arr.map((part) => Str.split("M")(part.path).length - ONE),
    );
    const counts = pipe(
      TRACKS,
      Arr.map((track) => plan.notes[track].length),
    );

    expect(drawn).toStrictEqual([...counts, plan.hits.length]);
  });
});
