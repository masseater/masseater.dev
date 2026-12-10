import { Array as Arr, Order, pipe } from "effect";

import { pitchClass } from "#/song/index.ts";

import { NO_ROOT } from "./units.ts";

/** @hime5 nembrook.chords.low-bass */
const LOW_BASS = 28;

/** @hime5 nembrook.render-medley.chords.plan-chord */
export interface PlanChord {
  readonly name: string;
  readonly root: number;
  readonly bass: number;
  readonly pcs: readonly number[];
}

/** @hime5 nembrook.chords.silent */
export const SILENT: PlanChord = { name: "NC", root: NO_ROOT, bass: NO_ROOT, pcs: [] };

export const isSilent = (chord: PlanChord): boolean => chord.root === NO_ROOT;

export const holds = (chord: PlanChord, pitch: number): boolean =>
  chord.pcs.includes(pitchClass(pitch));

export const pool = (chord: PlanChord, lo: number, hi: number): readonly number[] =>
  pipe(
    Arr.range(lo, hi),
    Arr.filter((pitch) => holds(chord, pitch)),
  );

export const voice = (chord: PlanChord, lo: number): readonly number[] =>
  pipe(
    chord.pcs,
    Arr.map((pc) => lo + pitchClass(pc - lo)),
    Arr.sortBy(Order.Number),
  );

export const lowRoot = (pc: number): number => LOW_BASS + pitchClass(pc - LOW_BASS);
