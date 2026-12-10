import { Array as Arr, Order, pipe } from "effect";

import { count, ratio, runs } from "#/tally.ts";

import { NO_ROOT, PITCH_CLASSES, REST, STEPS_PER_BEAT, TRIAD, pitchClass } from "./song.ts";
import type { Song } from "./song.ts";

/** @hime5 nembrook.stack.none */
const NONE = 0;

/** @hime5 nembrook.stack.member */
const MEMBER = 1;

/** @hime5 nembrook.stack.half */
const HALF = 0.5;

/** @hime5 nembrook.stack.shared-tones */
const SHARED_TONES = 2;

/** @hime5 nembrook.stack.interval */
const INTERVAL = { semitoneUp: 1, toneUp: 2, tritone: 6, toneDown: 10, semitoneDown: 11 } as const;

/** @hime5 nembrook.stack.shift */
const SHIFT = { lowest: -6, highest: 5, halves: 2 } as const;

/** @hime5 nembrook.stack.weight */
const WEIGHT = { clash: -1.5, chords: 3, shift: 0.03 } as const;

/** @hime5 nembrook.stack.shifts */
export const SHIFTS: Arr.NonEmptyReadonlyArray<number> = Arr.range(SHIFT.lowest, SHIFT.highest);

/** @hime5 nembrook.song.stack.stack-span */
export interface StackSpan {
  readonly host: Song;
  readonly hostBeat: number;
  readonly guest: Song;
  readonly guestBeat: number;
  readonly shift: number;
  readonly beats: number;
}

/** @hime5 nembrook.song.stack.melody-fit */
export interface MelodyFit {
  readonly overlap: number;
  readonly consonant: number;
  readonly melodyClash: number;
  readonly hostClash: number;
  readonly guestClash: number;
}

/** @hime5 nembrook.song.stack.chord-fit */
export interface ChordFit {
  readonly chordBeats: number;
  readonly sameChords: number;
  readonly nearChords: number;
}

export interface StackFit extends MelodyFit, ChordFit {}

const sounding = (pitch: number): boolean => pitch >= NONE;

const transposed = (pitch: number, shift: number): number => {
  if (sounding(pitch)) {
    return pitch + shift;
  }
  return REST;
};

const hostPitch = (span: StackSpan, step: number): number =>
  span.host.melody[span.hostBeat * STEPS_PER_BEAT + step] ?? REST;

const guestPitch = (span: StackSpan, step: number): number =>
  transposed(span.guest.melody[span.guestBeat * STEPS_PER_BEAT + step] ?? REST, span.shift);

const together = (span: StackSpan, step: number): boolean =>
  sounding(hostPitch(span, step)) && sounding(guestPitch(span, step));

const intervalAt = (span: StackSpan, step: number): number =>
  pitchClass(hostPitch(span, step) - guestPitch(span, step));

const semitone = (interval: number): boolean =>
  interval === INTERVAL.semitoneUp || interval === INTERVAL.semitoneDown;

const rough = (interval: number): boolean =>
  interval === INTERVAL.toneUp || interval === INTERVAL.toneDown || interval === INTERVAL.tritone;

const melodiesClash = (span: StackSpan, step: number): boolean =>
  together(span, step) && semitone(intervalAt(span, step));

const consonantAt = (span: StackSpan, step: number): boolean =>
  together(span, step) && !semitone(intervalAt(span, step)) && !rough(intervalAt(span, step));

const clashesChord = (song: Song, beat: number, pitch: number): boolean =>
  song.clashes[beat * PITCH_CLASSES + pitchClass(pitch)] === MEMBER;

const beatOf = (step: number): number => Math.floor(step / STEPS_PER_BEAT);

const guestOnHost = (span: StackSpan, step: number): boolean =>
  sounding(guestPitch(span, step)) &&
  clashesChord(span.host, span.hostBeat + beatOf(step), guestPitch(span, step));

const hostOnGuest = (span: StackSpan, step: number): boolean =>
  sounding(hostPitch(span, step)) &&
  clashesChord(span.guest, span.guestBeat + beatOf(step), hostPitch(span, step) - span.shift);

const hostRoot = (span: StackSpan, beat: number): number =>
  span.host.roots[span.hostBeat + beat] ?? NO_ROOT;

const guestRoot = (span: StackSpan, beat: number): number =>
  span.guest.roots[span.guestBeat + beat] ?? NO_ROOT;

const bothChords = (span: StackSpan, beat: number): boolean =>
  hostRoot(span, beat) >= NONE && guestRoot(span, beat) >= NONE;

const sameChord = (span: StackSpan, beat: number): boolean =>
  bothChords(span, beat) &&
  hostRoot(span, beat) === pitchClass(guestRoot(span, beat) + span.shift) &&
  span.host.thirds[span.hostBeat + beat] === span.guest.thirds[span.guestBeat + beat];

const hasTone = (song: Song, beat: number, tone: number): boolean =>
  song.tones[beat * PITCH_CLASSES + tone] === MEMBER;

const sharesTone = (span: StackSpan, beat: number, tone: number): boolean =>
  tone >= NONE && hasTone(span.guest, span.guestBeat + beat, pitchClass(tone - span.shift));

const sharedTones = (span: StackSpan, beat: number): number =>
  count(TRIAD)((slot) =>
    sharesTone(span, beat, span.host.triads[(span.hostBeat + beat) * TRIAD + slot] ?? NO_ROOT),
  );

const nearChord = (span: StackSpan, beat: number): boolean =>
  bothChords(span, beat) && !sameChord(span, beat) && sharedTones(span, beat) >= SHARED_TONES;

export const overlapOf = (span: StackSpan): number =>
  count(span.beats * STEPS_PER_BEAT)((step) => together(span, step));

export const melodyClashOf = (span: StackSpan): number =>
  runs(span.beats * STEPS_PER_BEAT)((step) => melodiesClash(span, step));

export const melodyFit = (span: StackSpan): MelodyFit => {
  const steps = span.beats * STEPS_PER_BEAT;
  return {
    overlap: overlapOf(span),
    consonant: count(steps)((step) => consonantAt(span, step)),
    melodyClash: melodyClashOf(span),
    hostClash: runs(steps)((step) => guestOnHost(span, step)),
    guestClash: runs(steps)((step) => hostOnGuest(span, step)),
  };
};

export const chordFit = (span: StackSpan): ChordFit => ({
  chordBeats: count(span.beats)((beat) => bothChords(span, beat)),
  sameChords: count(span.beats)((beat) => sameChord(span, beat)),
  nearChords: count(span.beats)((beat) => nearChord(span, beat)),
});

export const stackFit = (span: StackSpan): StackFit => ({
  ...melodyFit(span),
  ...chordFit(span),
});

export const clashOf = (fit: MelodyFit): number =>
  fit.melodyClash + Math.min(fit.hostClash, fit.guestClash);

export const hostCarriesChords = (fit: MelodyFit): boolean => fit.hostClash <= fit.guestClash;

export const chordAgreement = (fit: ChordFit): number =>
  ratio({ part: fit.sameChords + HALF * fit.nearChords, whole: fit.chordBeats });

export const sameChordShare = (fit: ChordFit): number =>
  ratio({ part: fit.sameChords, whole: fit.chordBeats });

export const consonance = (fit: MelodyFit): number =>
  ratio({ part: fit.consonant, whole: fit.overlap });

/** @hime5 nembrook.song.stack.shifted-fit */
export interface ShiftedFit {
  readonly shift: number;
  readonly fit: StackFit;
}

const valueOf = ({ shift, fit }: ShiftedFit): number =>
  WEIGHT.clash * clashOf(fit) +
  WEIGHT.chords * chordAgreement(fit) +
  consonance(fit) -
  WEIGHT.shift * Math.abs(shift);

export const bestStack = (span: Omit<StackSpan, "shift">): ShiftedFit =>
  pipe(
    SHIFTS,
    Arr.map((shift) => ({ shift, fit: stackFit({ ...span, shift }) })),
    Arr.max(Order.mapInput(Order.Number, valueOf)),
  );

export const splitShift = (shift: number): readonly [host: number, guest: number] => {
  const guest = Math.ceil(shift / SHIFT.halves);
  return [guest - shift, guest];
};
