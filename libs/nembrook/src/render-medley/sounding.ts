import { Array as Arr, pipe } from "effect";

import { STEPS_PER_BAR, pitchClass } from "#/song/index.ts";

import type { PlannedNote, Score, Span, Track } from "./score.ts";
import { NONE, OCTAVE } from "./units.ts";

/** @hime5 nembrook.sounding.melodic */
export const MELODIC = ["Lead", "Counter"] as const satisfies readonly Track[];

/** @hime5 nembrook.sounding.accompaniment */
export const ACCOMPANIMENT = [
  "Pad",
  "Stab",
  "Arp",
  "Arp 2",
  "Run",
] as const satisfies readonly Track[];

/** @hime5 nembrook.sounding.min-overlap */
export const MIN_OVERLAP = 0.7;

/** @hime5 nembrook.sounding.share */
const SHARE = 0.8;

/** @hime5 nembrook.sounding.end-trim */
const END_TRIM = 0.01;

/** @hime5 nembrook.sounding.semitone */
const SEMITONE = 1;

/** @hime5 nembrook.sounding.octave-shifts */
const OCTAVE_SHIFTS = [-OCTAVE, NONE, OCTAVE] as const;

/** @hime5 nembrook.render-medley.sounding */
export interface Sounding extends PlannedNote {
  readonly part: Track;
}

/** @hime5 nembrook.render-medley.sounding.index */
export type Index = ReadonlyMap<number, readonly Sounding[]>;

export const clashPair = (accompaniment: number, melody: number): boolean =>
  pipe(
    OCTAVE_SHIFTS,
    Arr.some((shift) => {
      const other = melody + shift;
      const low = Math.min(accompaniment, other);
      const high = Math.max(accompaniment, other);
      return high !== low && (high - low) % OCTAVE === SEMITONE;
    }),
  );

export const clashesWith = (pitch: number, against: readonly Sounding[]): boolean =>
  pipe(
    against,
    Arr.some((other) => clashPair(pitch, other.pitch)),
  );

export const overlapOf = (left: Span, right: Span): number =>
  Math.min(left.start + left.len, right.start + right.len) - Math.max(left.start, right.start);

const barsOf = (note: Span): readonly number[] =>
  Arr.range(
    Math.floor(note.start / STEPS_PER_BAR),
    Math.floor((note.start + note.len - END_TRIM) / STEPS_PER_BAR),
  );

export const indexOf = (notes: readonly Sounding[]): Index => {
  const index = new Map<number, Sounding[]>();
  for (const note of notes) {
    for (const bar of barsOf(note)) {
      index.set(bar, [...(index.get(bar) ?? []), note]);
    }
  }
  return index;
};

export const near = (index: Index, note: Span): readonly Sounding[] => [
  ...new Set(
    pipe(
      barsOf(note),
      Arr.flatMap((bar) => index.get(bar) ?? []),
    ),
  ),
];

export const over = (index: Index, note: PlannedNote): readonly Sounding[] =>
  pipe(
    near(index, note),
    Arr.filter((other) => overlapOf(note, other) >= Math.min(MIN_OVERLAP, SHARE * note.len)),
  );

export const melodyIndex = (score: Score): Index =>
  indexOf(
    pipe(
      MELODIC,
      Arr.flatMap((part) =>
        pipe(
          score[part],
          Arr.map((note) => ({
            pitch: note.pitch,
            start: note.start,
            len: note.len,
            vel: note.vel,
            part,
          })),
        ),
      ),
    ),
  );

export const toneIn = (pcs: readonly number[], pitch: number): boolean =>
  pcs.includes(pitchClass(pitch));
