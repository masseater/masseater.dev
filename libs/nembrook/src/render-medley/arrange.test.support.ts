import { Array as Arr, pipe } from "effect";

import { tune } from "#/song/index.test.support.ts";
import type { SongData } from "#/song/index.ts";

import type { Design } from "./design.ts";

/** @hime5 nembrook.arrange.test.support.song-keys */
export const SONG_KEYS = ["first", "second", "third"] as const;

/** @hime5 nembrook.arrange.test.support.bars */
export const BARS = 8;

/** @hime5 nembrook.arrange.test.support.roots */
const ROOTS = { first: 0, second: 2, third: 5 } as const;

export const songs = (): ReadonlyMap<string, SongData> =>
  new Map(
    pipe(
      SONG_KEYS,
      Arr.map((key) => [key, tune({ key, root: ROOTS[key] })] as const),
    ),
  );

export const design = (): Design => ({
  bpm: 170,
  bars: BARS,
  blocks: [
    { layer: 0, song: "first", srcBar: 0, bars: 4, at: 0, shift: 0 },
    { layer: 0, song: "second", srcBar: 8, bars: 4, at: 4, shift: -2 },
    { layer: 1, song: "third", srcBar: 16, bars: 4, at: 2, shift: 3 },
  ],
});
