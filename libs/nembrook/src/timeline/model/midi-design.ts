import { Array as Arr, Order, pipe } from "effect";

import { baseRow, endOf } from "#/project/index.ts";
import type { Block } from "#/project/index.ts";

/** @hime5 nembrook.midi-design.none */
const NONE = 0;

const highest = (values: readonly number[]): number =>
  pipe(values, Arr.append(NONE), Arr.max(Order.Number));

/** @stability experimental */
export type MidiBlock = Omit<Block, "id" | "from">;

/** @stability experimental */
export const midiKey = (design: Readonly<{ bpm: number; blocks: readonly MidiBlock[] }>): string =>
  pipe(
    design.blocks,
    Arr.map(
      (block) =>
        `${block.layer}:${block.song}:${block.srcBar}:${block.bars}:${block.at}:${block.shift}`,
    ),
    Arr.prepend(String(design.bpm)),
    Arr.join("|"),
  );

/** @stability experimental */
export const midiDesign = ({
  blocks,
  bpm,
}: Readonly<{ blocks: readonly Block[]; bpm: number }>): {
  readonly bpm: number;
  readonly bars: number;
  readonly blocks: readonly MidiBlock[];
} => ({
  bpm,
  bars: highest(pipe(baseRow(blocks), Arr.map(endOf))),
  blocks: pipe(
    blocks,
    Arr.map(({ layer, song, srcBar, bars, at, shift }) => ({
      layer,
      song,
      srcBar,
      bars,
      at,
      shift,
    })),
  ),
});
