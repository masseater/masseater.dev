import { Array as Arr, Option, Order, pipe } from "effect";

import type { HotPart, Song } from "#/song/index.ts";
import { reach, sum } from "#/tally.ts";

import { ratioDigits } from "./cores.ts";
import type { Subject } from "./subject.ts";

/** @hime5 nembrook.hot.none */
const NONE = 0;

/** @hime5 nembrook.hot.one */
const ONE = 1;

/** @hime5 nembrook.hot.hot-rank */
const HOT_RANK = 0.65;

/** @hime5 nembrook.hot.shortest */
const SHORTEST = 2;

/** @hime5 nembrook.hot.sung */
const SUNG = 0.3;

/** @hime5 nembrook.hot.kept */
const KEPT = 4;

/** @hime5 nembrook.hot.snap-bars */
const SNAP_BARS = 2;

const hotAt = (song: Song, bar: number): boolean => (song.rank[bar] ?? NONE) >= HOT_RANK;

const meanOf = (values: readonly number[], part: Pick<HotPart, "bar" | "bars">): number =>
  sum(part.bars)((offset) => values[part.bar + offset] ?? NONE) / part.bars;

const runFrom = (song: Song, bar: number): HotPart => {
  const bars = reach(song.bars.length - bar)((offset) => hotAt(song, bar + offset));
  return { bar, bars, heat: ratioDigits(meanOf(song.heat, { bar, bars })) };
};

const runsOf = (song: Song): readonly HotPart[] =>
  pipe(
    Arr.fromIterable(song.bars.keys()),
    Arr.filter((bar) => hotAt(song, bar) && !hotAt(song, bar - ONE)),
    Arr.map((bar) => runFrom(song, bar)),
    Arr.filter((part) => part.bars >= SHORTEST && meanOf(song.vocal, part) >= SUNG),
  );

const snapped = (subject: Subject, part: HotPart): HotPart =>
  pipe(
    subject.bounds,
    Arr.findFirst((bound) => Math.abs(bound.bar - part.bar) <= SNAP_BARS),
    Option.match({
      onNone: () => part,
      onSome: (bound) => ({ ...part, bar: bound.bar }),
    }),
  );

const byHeat = Order.flip(Order.mapInput(Order.Number, (part: HotPart) => part.heat));

const byBar = Order.mapInput(Order.Number, (part: HotPart) => part.bar);

export const hotPartsOf = (subject: Subject): readonly HotPart[] =>
  pipe(
    runsOf(subject.song),
    Arr.sortBy(byHeat),
    Arr.take(KEPT),
    Arr.map((part) => snapped(subject, part)),
    Arr.dedupeWith((first, second) => first.bar === second.bar),
    Arr.sortBy(byBar),
  );
