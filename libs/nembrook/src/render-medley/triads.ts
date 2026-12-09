import { Array as Arr, Boolean as Bool, Number as Num, Order, pipe } from "effect";

import { PITCH_CLASSES, pitchClass } from "#/song/index.ts";

import type { PlanChord } from "./chords.ts";
import type { Placed } from "./lead.ts";
import { NONE, ONE } from "./units.ts";

/** @hime5 nembrook.triads.names */
const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"] as const;

/** @hime5 nembrook.triads.minor-third */
const MINOR_THIRD = 3;

/** @hime5 nembrook.triads.major-third */
const MAJOR_THIRD = 4;

/** @hime5 nembrook.triads.fifth */
const FIFTH = 7;

/** @hime5 nembrook.triads.preferred-bonus */
const PREFERRED_BONUS = 0.4;

/** @hime5 nembrook.triads.clash-penalty */
const CLASH_PENALTY = -0.9;

/** @hime5 nembrook.render-medley.triads.triad */
interface Triad {
  readonly root: number;
  readonly minor: boolean;
  readonly pcs: readonly number[];
}

/** @hime5 nembrook.render-medley.triads.scored */
interface Scored {
  readonly triad: Triad;
  readonly score: number;
}

const third = (minor: boolean): number =>
  Bool.match(minor, { onFalse: () => MAJOR_THIRD, onTrue: () => MINOR_THIRD });

const triadOf = (root: number, minor: boolean): Triad => ({
  root,
  minor,
  pcs: [root, (root + third(minor)) % PITCH_CLASSES, (root + FIFTH) % PITCH_CLASSES],
});

/** @hime5 nembrook.triads.triads */
const TRIADS = pipe(
  Arr.range(NONE, PITCH_CLASSES - ONE),
  Arr.flatMap((root) => Arr.make(triadOf(root, false), triadOf(root, true))),
);

const clashing = (pcs: readonly number[], pc: number): boolean =>
  !pcs.includes(pc) && (pcs.includes(pitchClass(pc - ONE)) || pcs.includes(pitchClass(pc + ONE)));

const worth = (triad: Triad, note: Placed): number => {
  const pc = pitchClass(note.pitch);
  if (triad.pcs.includes(pc)) {
    return note.len;
  }
  if (clashing(triad.pcs, pc)) {
    return note.len * CLASH_PENALTY;
  }
  return NONE;
};

const triadScore = (triad: Triad, notes: readonly Placed[], preferred: number): number =>
  Bool.match(triad.root === preferred, {
    onFalse: () => NONE,
    onTrue: () => PREFERRED_BONUS,
  }) +
  Num.sumAll(
    pipe(
      notes,
      Arr.map((note) => worth(triad, note)),
    ),
  );

const byScore = Order.mapInput(Order.Number, (scored: Scored) => scored.score);

export const fromMelody = (notes: readonly Placed[], preferred: number): PlanChord => {
  const { triad } = pipe(
    TRIADS,
    Arr.map((candidate) => ({ triad: candidate, score: triadScore(candidate, notes, preferred) })),
    Arr.max(byScore),
  );
  return {
    name: `${NAMES[triad.root] ?? ""}${Bool.match(triad.minor, { onFalse: () => "", onTrue: () => "m" })}`,
    root: triad.root,
    bass: triad.root,
    pcs: triad.pcs,
  };
};
