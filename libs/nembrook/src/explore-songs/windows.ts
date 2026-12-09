import { Array as Arr, pipe } from "effect";

import { BEATS_PER_BAR, REST, STEPS_PER_BAR, STEPS_PER_BEAT, barBeat } from "#/song/index.ts";
import type { Song } from "#/song/index.ts";
import { count, sum } from "#/tally.ts";

/** @hime5 nembrook.explore-songs.windows.none */
const NONE = 0;

/** @hime5 nembrook.explore-songs.windows.one */
const ONE = 1;

/** @hime5 nembrook.explore-songs.windows.window-bars */
export const WINDOW_BARS = 4;

/** @hime5 nembrook.explore-songs.windows.window-beats */
export const WINDOW_BEATS = WINDOW_BARS * BEATS_PER_BAR;

/** @hime5 nembrook.explore-songs.windows.window */
export interface Window {
  readonly bar: number;
  readonly beat: number;
  readonly vocal: number;
  readonly hot: number;
  readonly sung: number;
}

/** @hime5 nembrook.explore-songs.windows.bar-range */
export interface BarRange {
  readonly song: Song;
  readonly from: number;
  readonly to: number;
}

const beatAt = (song: Song, bar: number): number => song.bars[bar] ?? Number.NaN;

export const contiguous = ({ song, from, to }: BarRange): boolean => {
  const bars = to - from + ONE;
  return (
    count(bars)(
      (offset) => beatAt(song, from + offset) === beatAt(song, from) + BEATS_PER_BAR * offset,
    ) === bars
  );
};

const meanOver = (values: readonly number[], bar: number): number =>
  sum(WINDOW_BARS)((offset) => values[bar + offset] ?? NONE) / WINDOW_BARS;

const windowAt = (song: Song, bar: number): Window => {
  const beat = barBeat({ song, bar });
  return {
    bar,
    beat,
    vocal: meanOver(song.vocal, bar),
    hot: meanOver(song.rank, bar),
    sung: count(WINDOW_BARS * STEPS_PER_BAR)(
      (step) => (song.melody[beat * STEPS_PER_BEAT + step] ?? REST) >= NONE,
    ),
  };
};

export const windowsOf = (song: Song): readonly Window[] =>
  pipe(
    Arr.fromIterable(song.bars.keys()),
    Arr.filter((bar) => contiguous({ song, from: bar, to: bar + WINDOW_BARS - ONE })),
    Arr.map((bar) => windowAt(song, bar)),
  );
