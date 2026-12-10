import { Array as Arr, Option, Order, pipe, Number as Num } from "effect";

import { STEPS_PER_BAR, pitchClass } from "#/song/index.ts";

import { isSilent } from "./chords.ts";
import type { DesignBlock } from "./design.ts";
import { trimmed } from "./lead.ts";
import type { Placed } from "./lead.ts";
import { byStart, TRACK } from "./score.ts";
import type { Span, Voiced } from "./score.ts";
import { meanPitch, originOf, songOf } from "./sections.ts";
import type { Songs } from "./sections.ts";
import { chordAt } from "./segments.ts";
import type { Harmony } from "./segments.ts";
import { HALF, NONE, OCTAVE, ONE } from "./units.ts";

/** @hime5 nembrook.counter.lowest */
const LOWEST = 55;

/** @hime5 nembrook.counter.highest */
const HIGHEST = 95;

/** @hime5 nembrook.counter.apart */
const APART = 6;

/** @hime5 nembrook.counter.ideal-apart */
const IDEAL_APART = 9;

/** @hime5 nembrook.counter.counter-velocity */
const COUNTER_VELOCITY = 104;

/** @hime5 nembrook.counter.counter-gate */
const COUNTER_GATE = 0.2;

/** @hime5 nembrook.counter.clash-overlap */
const CLASH_OVERLAP = 1;

/** @hime5 nembrook.counter.short-note */
const SHORT_NOTE = 2;

/** @hime5 nembrook.counter.semitone */
const SEMITONE = 1;

/** @hime5 nembrook.counter.near-bend */
const NEAR_BEND = 1;

/** @hime5 nembrook.counter.far-bend */
const FAR_BEND = 2;

/** @hime5 nembrook.counter.bends */
const BENDS = [-NEAR_BEND, NEAR_BEND, -FAR_BEND, FAR_BEND] as const;

/** @hime5 nembrook.counter.octaves */
const OCTAVES = [-OCTAVE, NONE, OCTAVE] as const;

/** @hime5 nembrook.render-medley.counter.counter-input */
export interface CounterInput {
  readonly guests: readonly DesignBlock[];
  readonly songs: Songs;
  readonly melody: readonly Placed[];
  readonly harmony: Harmony;
}

const semitoneApart = (left: number, right: number): boolean => {
  const interval = pitchClass(left - right);
  return interval === SEMITONE || interval === OCTAVE - SEMITONE;
};

const overlapsLead = (melody: readonly Placed[], pitch: number, note: Span): boolean =>
  pipe(
    melody,
    Arr.some(
      (lead) =>
        Math.min(lead.start + lead.len, note.start + note.len) - Math.max(lead.start, note.start) >=
          CLASH_OVERLAP && semitoneApart(pitch, lead.pitch),
    ),
  );

const badOnChord = (harmony: Harmony, pitch: number, note: Span): boolean => {
  const chord = chordAt(harmony, note.start);
  if (isSilent(chord) || note.len < SHORT_NOTE) {
    return false;
  }
  const pc = pitchClass(pitch);
  const above = pipe(
    chord.pcs,
    Arr.some((tone) => pitchClass(tone + ONE) === pc),
  );
  const below = pipe(
    chord.pcs,
    Arr.some((tone) => pitchClass(tone - ONE) === pc),
  );
  return !chord.pcs.includes(pc) && (above || below) && above;
};

const guestNotes = (guest: DesignBlock, songs: Songs): readonly Span[] => {
  const song = songOf(songs, guest.song);
  const origin = originOf(song, guest.srcBar);
  const length = guest.bars * STEPS_PER_BAR;
  return pipe(
    song.notes,
    Arr.filter((note) => note.start >= origin && note.start < origin + length),
    Arr.map((note) => ({
      pitch: note.pitch + guest.shift,
      start: guest.at * STEPS_PER_BAR + note.start - origin,
      len: Math.min(note.len, length - (note.start - origin)),
    })),
  );
};

/** @hime5 nembrook.render-medley.counter.choice */
interface Choice {
  readonly offset: number;
  readonly low: number;
  readonly high: number;
  readonly distance: number;
}

const byDistance = Order.combine(
  Order.mapInput(Order.Boolean, (choice: Choice) => choice.distance < APART),
  Order.mapInput(Order.Number, (choice: Choice) => Math.abs(choice.distance - IDEAL_APART)),
);

const octaveOf = (notes: readonly Span[], melody: readonly Placed[]): number => {
  const under = pipe(
    melody,
    Arr.filter((lead) =>
      pipe(
        notes,
        Arr.some(
          (note) => lead.start < note.start + note.len && note.start < lead.start + lead.len,
        ),
      ),
    ),
  );
  const leadMean = meanPitch(under);
  const guestMean = meanPitch(notes);
  const pitches = pipe(
    notes,
    Arr.map((note) => note.pitch),
  );
  const lowest = Arr.match(pitches, {
    onEmpty: () => Number.POSITIVE_INFINITY,
    onNonEmpty: Arr.min(Num.Order),
  });
  const highest = Arr.match(pitches, {
    onEmpty: () => Number.NEGATIVE_INFINITY,
    onNonEmpty: Arr.max(Num.Order),
  });
  return pipe(
    OCTAVES,
    Arr.map((offset) => ({
      offset,
      low: lowest + offset,
      high: highest + offset,
      distance: Math.abs(guestMean + offset - leadMean),
    })),
    Arr.filter((choice) => choice.low >= LOWEST && choice.high <= HIGHEST),
    Arr.sortBy(byDistance),
    Arr.head,
    Option.map((choice) => choice.offset),
    Option.getOrElse(() => NONE),
  );
};

const settled = (input: CounterInput, note: Span, pitch: number): Option.Option<number> => {
  const fine = (candidate: number): boolean =>
    !badOnChord(input.harmony, candidate, note) && !overlapsLead(input.melody, candidate, note);
  if (fine(pitch)) {
    return Option.some(pitch);
  }
  const chord = chordAt(input.harmony, note.start);
  const offChord = (candidate: number): number =>
    Number(!chord.pcs.includes(pitchClass(candidate)));
  const byBend = Order.combine(
    Order.mapInput(Order.Number, offChord),
    Order.mapInput(Order.Number, (candidate: number) => Math.abs(candidate - pitch)),
  );
  return pipe(
    BENDS,
    Arr.map((bend) => pitch + bend),
    Arr.filter(fine),
    Arr.sortBy(byBend),
    Arr.head,
  );
};

const guestPart = (input: CounterInput, guest: DesignBlock): readonly Span[] => {
  const notes = guestNotes(guest, input.songs);
  const offset = octaveOf(notes, input.melody);
  return pipe(
    notes,
    Arr.flatMap((note) =>
      pipe(
        settled(input, note, note.pitch + offset),
        Option.map((pitch) => ({ pitch, start: note.start, len: note.len })),
        Option.toArray,
      ),
    ),
  );
};

export const counterOf = (input: CounterInput): readonly Voiced[] => {
  const parts = pipe(
    input.guests,
    Arr.flatMap((guest) => guestPart(input, guest)),
    Arr.sortBy(byStart),
  );
  return pipe(
    parts,
    Arr.map((note, index): Voiced => {
      const fitted = trimmed(note, pipe(parts, Arr.get(index + ONE)));
      return {
        track: TRACK.counter,
        pitch: fitted.pitch,
        start: fitted.start,
        len: Math.max(HALF, fitted.len - COUNTER_GATE),
        vel: COUNTER_VELOCITY,
      };
    }),
  );
};
