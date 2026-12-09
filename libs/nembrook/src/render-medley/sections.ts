import { Array as Arr, Number as Num, Option, pipe } from "effect";

import { BEATS_PER_BAR, STEPS_PER_BAR, STEPS_PER_BEAT } from "#/song/index.ts";
import type { SongData } from "#/song/index.ts";

import { sectionsOf } from "./design.ts";
import type { Design, DesignBlock } from "./design.ts";
import { NONE, OCTAVE, ONE } from "./units.ts";

/** @hime5 nembrook.sections.pickup-steps */
const PICKUP_STEPS = 8;

/** @hime5 nembrook.sections.lead-center */
const LEAD_CENTER = 76;

/** @hime5 nembrook.sections.min-weight */
const MIN_WEIGHT = 1e-9;

/** @hime5 nembrook.sections.mean-fallback */
const MEAN_FALLBACK = 80;

/** @hime5 nembrook.render-medley.sections.weighted */
export interface Weighted {
  readonly pitch: number;
  readonly len: number;
}

/** @hime5 nembrook.render-medley.sections.source-note */
export interface SourceNote extends Weighted {
  readonly start: number;
}

/** @hime5 nembrook.render-medley.sections.section */
export interface Section extends DesignBlock {
  readonly id: number;
  readonly oct: number;
}

/** @hime5 nembrook.render-medley.sections.songs */
export type Songs = ReadonlyMap<string, SongData>;

export const songOf = (songs: Songs, key: string): SongData =>
  Option.getOrThrowWith(
    Option.fromNullishOr(songs.get(key)),
    () => new Error(`no song data for ${key}`),
  );

export const originOf = (song: SongData, srcBar: number): number =>
  (song.bars[srcBar] ?? NONE) * STEPS_PER_BEAT;

export const sourceNotes = (
  song: SongData,
  srcBar: number,
  bars: number,
): readonly SourceNote[] => {
  const origin = originOf(song, srcBar);
  const end = origin + bars * STEPS_PER_BAR;
  return pipe(
    song.notes,
    Arr.filter((note) => note.start >= origin - PICKUP_STEPS && note.start < end),
    Arr.map((note) => ({
      start: note.start - origin,
      len: Math.min(note.len, bars * STEPS_PER_BAR - (note.start - origin)),
      pitch: note.pitch,
    })),
  );
};

export const meanPitch = (notes: readonly Weighted[]): number => {
  if (notes.length === NONE) {
    return MEAN_FALLBACK;
  }
  const weight = Num.sumAll(
    pipe(
      notes,
      Arr.map((note) => note.len),
    ),
  );
  const weighted = Num.sumAll(
    pipe(
      notes,
      Arr.map((note) => note.pitch * note.len),
    ),
  );
  return weighted / Math.max(MIN_WEIGHT, weight);
};

const contiguous = (song: SongData, block: DesignBlock): boolean => {
  if (block.bars <= ONE) {
    return true;
  }
  const first = song.bars[block.srcBar] ?? NONE;
  return pipe(
    Arr.range(ONE, block.bars - ONE),
    Arr.every(
      (offset) => (song.bars[block.srcBar + offset] ?? NONE) - first === BEATS_PER_BAR * offset,
    ),
  );
};

/** @hime5 nembrook.render-medley.sections.slot */
interface Slot {
  readonly block: DesignBlock;
  readonly next: number;
}

const checkBlock = (songs: Songs, slot: Slot): void => {
  const { block, next } = slot;
  if (block.at + block.bars !== next) {
    throw new Error(
      `section ${block.song} ends at ${block.at + block.bars}, next starts at ${next}`,
    );
  }
  if (!contiguous(songOf(songs, block.song), block)) {
    throw new Error(`${block.song} bar ${block.srcBar} does not run on contiguously`);
  }
};

const octaveOf = (block: DesignBlock, songs: Songs): number => {
  const notes = sourceNotes(songOf(songs, block.song), block.srcBar, block.bars);
  return OCTAVE * Math.round((LEAD_CENTER - (meanPitch(notes) + block.shift)) / OCTAVE);
};

export const sectionsFor = (design: Design, songs: Songs): readonly Section[] => {
  const blocks = sectionsOf(design);
  for (const [index, block] of blocks.entries()) {
    const next = pipe(
      Arr.get(blocks, index + ONE),
      Option.map((other) => other.at),
      Option.getOrElse(() => design.bars),
    );
    checkBlock(songs, { block, next });
  }
  return pipe(
    blocks,
    Arr.map((block, id) => ({
      layer: block.layer,
      song: block.song,
      srcBar: block.srcBar,
      bars: block.bars,
      at: block.at,
      shift: block.shift,
      id,
      oct: octaveOf(block, songs),
    })),
  );
};
