import { Array as Arr, Option, Order, pipe, Number as Num } from "effect";

import type { Block } from "#/project/index.ts";
import { barSeconds } from "#/song/index.ts";
import type { HotPart, Song } from "#/song/index.ts";

import type { Field } from "./messages.ts";

/** @hime5 nembrook.grid.none */
const NONE = 0;

/** @hime5 nembrook.grid.one */
const ONE = 1;

/** @hime5 nembrook.grid.shift-limit */
const SHIFT_LIMIT = 12;

/** @hime5 nembrook.grid.threshold */
const THRESHOLD = 5;

/** @hime5 nembrook.grid.bar-width */
export const BAR_WIDTH = 22;

/** @hime5 nembrook.grid.lane-height */
export const LANE_HEIGHT = 45;

/** @hime5 nembrook.grid.new-bars */
export const NEW_BARS = 4;

/** @hime5 nembrook.grid.tail-bars */
const TAIL_BARS = 8;

/** @hime5 nembrook.grid.least-bars */
const LEAST_BARS = 40;

/** @hime5 nembrook.timeline.model.grid.edit */
export interface Edit {
  readonly block: Block;
  readonly song: Song;
  readonly layers: number;
}

const clamp = (value: number, least: number, most: number): number =>
  Num.clamp(value, { minimum: least, maximum: most });

export const shownBars = (total: number): number => Math.max(total + TAIL_BARS, LEAST_BARS);

export const hasMoved = ({ dx, dy }: Readonly<{ dx: number; dy: number }>): boolean =>
  Math.hypot(dx, dy) >= THRESHOLD;

export const stepsOf = ({
  dx,
  dy,
}: Readonly<{ dx: number; dy: number }>): Readonly<{ bars: number; lanes: number }> => ({
  bars: Math.round(dx / BAR_WIDTH),
  lanes: Math.round(dy / LANE_HEIGHT),
});

export const sourceSeconds = ({
  block,
  song,
  offset,
}: Readonly<{ block: Block; song: Song; offset: number }>): number =>
  barSeconds({ song, bar: Math.min(song.bars.length - ONE, block.srcBar + offset) });

export const stepped = ({
  block,
  song,
  layers,
  field,
  delta,
}: Edit & Readonly<{ field: Field; delta: number }>): Block => {
  const { length } = song.bars;
  const patch = {
    src: { srcBar: clamp(block.srcBar + delta, NONE, length - block.bars) },
    len: { bars: clamp(block.bars + delta, ONE, length - block.srcBar) },
    shift: { shift: clamp(block.shift + delta, -SHIFT_LIMIT, SHIFT_LIMIT) },
    at: { at: Math.max(NONE, block.at + delta) },
    layer: { layer: clamp(block.layer + delta, NONE, layers - ONE) },
  } as const;
  return { ...block, ...patch[field] };
};

export const dropped = ({
  block,
  layers,
  bars,
  lanes,
}: Readonly<{ block: Block; layers: number; bars: number; lanes: number }>): Block => ({
  ...block,
  at: Math.max(NONE, block.at + bars),
  layer: clamp(block.layer + lanes, NONE, layers - ONE),
});

const byHeat = Order.mapInput(Order.Number, (part: HotPart) => part.heat);
const hottestFirst = Order.flip(byHeat);

export const hottestBar = (parts: readonly HotPart[]): number =>
  pipe(
    parts,
    Arr.sortBy(hottestFirst),
    Arr.head,
    Option.map((part) => part.bar),
    Option.getOrElse(() => NONE),
  );
