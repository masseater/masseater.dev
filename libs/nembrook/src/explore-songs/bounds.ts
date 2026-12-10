import { Array as Arr, Option, Order, pipe } from "effect";

import { REST, STEPS_PER_BEAT, barBeat, entering, leaving } from "#/song/index.ts";
import type { Side, Song } from "#/song/index.ts";
import { reach, sum } from "#/tally.ts";

import { WINDOW_BARS, contiguous } from "./windows.ts";

/** @hime5 nembrook.bounds.none */
const NONE = 0;

/** @hime5 nembrook.bounds.one */
const ONE = 1;

/** @hime5 nembrook.bounds.scan */
const SCAN = { before: 8, after: 3, shortest: 3 } as const;

/** @hime5 nembrook.bounds.look */
const LOOK = { back: 32, ahead: 15 } as const;

/** @hime5 nembrook.explore-songs.bounds.edge */
export interface Edge extends Side {
  readonly vocal: number;
  readonly hot: number;
}

/** @hime5 nembrook.explore-songs.bounds.entry */
export interface Entry {
  readonly pitch: number;
  readonly pickup: number;
}

/** @hime5 nembrook.explore-songs.bounds.bound */
export interface Bound {
  readonly bar: number;
  readonly last: Option.Option<number>;
  readonly first: Option.Option<Entry>;
  readonly out: Edge;
  readonly into: Edge;
}

/** @hime5 nembrook.explore-songs.bounds.gap */
interface Gap {
  readonly end: number;
  readonly steps: number;
}

const pitchAt = (song: Song, step: number): number => song.melody[step] ?? REST;

const gapEndingAt = (song: Song, line: number, step: number): Gap => ({
  end: step + ONE,
  steps: reach(step - (line - SCAN.before) + ONE)((offset) => pitchAt(song, step - offset) < NONE),
});

const longestGap = (song: Song, line: number): Gap =>
  pipe(
    Arr.range(line - SCAN.before, line + SCAN.after),
    Arr.reverse,
    Arr.map((step) => gapEndingAt(song, line, step)),
    Arr.max(Order.mapInput(Order.Number, (gap: Gap) => gap.steps)),
  );

const lastBefore = (song: Song, line: number, gap: Gap): Option.Option<number> =>
  pipe(
    Arr.range(line - LOOK.back, gap.end - gap.steps - ONE),
    Arr.reverse,
    Arr.map((step) => pitchAt(song, step)),
    Arr.findFirst((pitch) => pitch >= NONE),
  );

const firstAfter = (song: Song, line: number, gap: Gap): Option.Option<Entry> =>
  pipe(
    Arr.range(gap.end, line + LOOK.ahead),
    Arr.map((step) => ({ pitch: pitchAt(song, step), pickup: step - line })),
    Arr.findFirst((entry) => entry.pitch >= NONE),
  );

const meanBefore = (values: readonly number[], bar: number): number =>
  sum(WINDOW_BARS)((offset) => (values[bar - ONE - offset] ?? NONE) / WINDOW_BARS);

const meanAfter = (values: readonly number[], bar: number): number =>
  sum(WINDOW_BARS)((offset) => (values[bar + offset] ?? NONE) / WINDOW_BARS);

const boundAt = (song: Song, bar: number): Option.Option<Bound> => {
  const line = barBeat({ song, bar }) * STEPS_PER_BEAT;
  const gap = longestGap(song, line);
  if (gap.steps < SCAN.shortest) {
    return Option.none();
  }
  return Option.some({
    bar,
    last: lastBefore(song, line, gap),
    first: firstAfter(song, line, gap),
    out: {
      ...leaving({ song, bar }),
      vocal: meanBefore(song.vocal, bar),
      hot: meanBefore(song.rank, bar),
    },
    into: {
      ...entering({ song, bar }),
      vocal: meanAfter(song.vocal, bar),
      hot: meanAfter(song.rank, bar),
    },
  });
};

export const boundsOf = (song: Song): readonly Bound[] =>
  pipe(
    Arr.fromIterable(song.bars.keys()),
    Arr.filter(
      (bar) =>
        bar >= WINDOW_BARS &&
        contiguous({ song, from: bar - WINDOW_BARS, to: bar + WINDOW_BARS - ONE }),
    ),
    Arr.map((bar) => boundAt(song, bar)),
    Arr.getSomes,
  );
