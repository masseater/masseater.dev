import { Array as Arr, Option, Order, pipe } from "effect";

import { count, ratio, sum } from "#/tally.ts";

import {
  BEATS_PER_BAR,
  NO_ROOT,
  PITCH_CLASSES,
  REST,
  STEPS_PER_BEAT,
  barBeat,
  pitchClass,
} from "./song.ts";
import type { Song, Spot } from "./song.ts";
import { SHIFTS } from "./stack.ts";

/** @hime5 nembrook.join.none */
const NONE = 0;

/** @hime5 nembrook.join.member */
const MEMBER = 1;

/** @hime5 nembrook.join.previous */
const PREVIOUS = 1;

/** @hime5 nembrook.join.phrase-bars */
const PHRASE_BARS = 4;

/** @hime5 nembrook.join.phrase-beats */
const PHRASE_BEATS = PHRASE_BARS * BEATS_PER_BAR;

/** @hime5 nembrook.join.chord-weight */
const CHORD_WEIGHT = 2;

/** @hime5 nembrook.join.unknown-cadence */
const UNKNOWN_CADENCE = 0.4;

/** @hime5 nembrook.join.weight */
const WEIGHT = { cadence: 1.2, key: 2, shift: 0.04 } as const;

/** @hime5 nembrook.join.cadence */
const CADENCE: Readonly<Record<number, number>> = {
  0: 0.8,
  1: 0.45,
  2: 0.5,
  3: 0.4,
  4: 0.4,
  5: 1,
  6: 0.1,
  7: 0.6,
  8: 0.4,
  9: 0.4,
  10: 0.5,
  11: 0.15,
};

/** @hime5 nembrook.song.join.side */
export interface Side {
  readonly root: number;
  readonly profile: readonly number[];
}

/** @hime5 nembrook.song.join.crossing */
export interface Crossing {
  readonly out: Side;
  readonly into: Side;
}

/** @hime5 nembrook.song.join.shifted-crossing */
export interface ShiftedCrossing extends Crossing {
  readonly shift: number;
}

/** @hime5 nembrook.song.join.join-fit */
export interface JoinFit {
  readonly shift: number;
  readonly chordMove: Option.Option<number>;
  readonly cadence: number;
  readonly keyFit: number;
}

const sungAs = (song: Song, step: number, tone: number): boolean => {
  const pitch = song.melody[step] ?? REST;
  return pitch >= NONE && pitchClass(pitch) === tone;
};

const profileOf = (song: Song, fromBeat: number): readonly number[] =>
  Arr.makeBy(
    PITCH_CLASSES,
    (tone) =>
      count(PHRASE_BEATS * STEPS_PER_BEAT)((step) =>
        sungAs(song, fromBeat * STEPS_PER_BEAT + step, tone),
      ) +
      CHORD_WEIGHT *
        count(PHRASE_BEATS)(
          (beat) => song.tones[(fromBeat + beat) * PITCH_CLASSES + tone] === MEMBER,
        ),
  );

export const leaving = (spot: Spot): Side => ({
  root: spot.song.roots[barBeat(spot) - PREVIOUS] ?? NO_ROOT,
  profile: profileOf(spot.song, barBeat(spot) - PHRASE_BEATS),
});

export const entering = (spot: Spot): Side => ({
  root: spot.song.roots[barBeat(spot)] ?? NO_ROOT,
  profile: profileOf(spot.song, barBeat(spot)),
});

const at = (profile: readonly number[], tone: number): number => profile[tone] ?? NONE;

const keyFitOf = ({ out, into, shift }: ShiftedCrossing): number => {
  const moved = (tone: number): number => at(into.profile, pitchClass(tone - shift));
  const dot = sum(PITCH_CLASSES)((tone) => at(out.profile, tone) * moved(tone));
  const outPower = sum(PITCH_CLASSES)((tone) => at(out.profile, tone) * at(out.profile, tone));
  const intoPower = sum(PITCH_CLASSES)((tone) => moved(tone) * moved(tone));
  return ratio({ part: dot, whole: Math.sqrt(outPower * intoPower) });
};

const chordMoveOf = ({ out, into, shift }: ShiftedCrossing): Option.Option<number> => {
  if (out.root < NONE || into.root < NONE) {
    return Option.none();
  }
  return Option.some(pitchClass(into.root + shift - out.root));
};

export const joinFit = (crossing: ShiftedCrossing): JoinFit => {
  const chordMove = chordMoveOf(crossing);
  return {
    shift: crossing.shift,
    chordMove,
    cadence: Option.match(chordMove, {
      onNone: () => UNKNOWN_CADENCE,
      onSome: (move) => CADENCE[move] ?? UNKNOWN_CADENCE,
    }),
    keyFit: keyFitOf(crossing),
  };
};

export const joinValue = (fit: JoinFit): number =>
  WEIGHT.cadence * fit.cadence + WEIGHT.key * fit.keyFit - WEIGHT.shift * Math.abs(fit.shift);

export const bestJoin = (crossing: Crossing): JoinFit =>
  pipe(
    SHIFTS,
    Arr.map((shift) => joinFit({ ...crossing, shift })),
    Arr.max(Order.mapInput(Order.Number, joinValue)),
  );
