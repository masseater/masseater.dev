import { Array as Arr, Boolean as Bool, Option, pipe } from "effect";

import { STEPS_PER_BAR, STEPS_PER_BEAT } from "#/entities/song/index.ts";

import { byStart } from "./score.ts";
import type { Span, Voiced } from "./score.ts";
import { songOf, sourceNotes } from "./sections.ts";
import type { Section, Songs } from "./sections.ts";
import { HALF, NONE, ONE } from "./units.ts";

const DOWNBEAT_VELOCITY = 118;
const OFFBEAT_VELOCITY = 108;
const LONG_NOTE = 3;
const LONG_GATE = 0.35;
const SHORT_GATE = 0.2;

export interface Placed extends Span {
  readonly section: number;
}

const cut = <Note extends Span>(note: Note, following: Span): Note =>
  Bool.match(note.start + note.len > following.start, {
    onFalse: () => note,
    onTrue: () => ({ ...note, len: Math.max(HALF, following.start - note.start) }),
  });

export const trimmed = <Note extends Span>(note: Note, next: Option.Option<Span>): Note =>
  Option.match(next, {
    onNone: () => note,
    onSome: (following) => cut(note, following),
  });

const placedOf = (section: Section, songs: Songs): readonly Placed[] =>
  pipe(
    sourceNotes(songOf(songs, section.song), section.srcBar, section.bars),
    Arr.map((note) => ({
      section: section.id,
      pitch: note.pitch + section.shift + section.oct,
      start: section.at * STEPS_PER_BAR + note.start,
      len: note.len,
    })),
  );

export const melodyOf = (sections: readonly Section[], songs: Songs): readonly Placed[] => {
  const placed = pipe(
    sections,
    Arr.flatMap((section) => placedOf(section, songs)),
    Arr.sortBy(byStart),
  );
  return pipe(
    placed,
    Arr.map((note, index) => trimmed(note, pipe(placed, Arr.get(index + ONE)))),
  );
};

const gateOf = (len: number): number =>
  Math.max(
    HALF,
    len -
      Bool.match(len >= LONG_NOTE, {
        onFalse: () => SHORT_GATE,
        onTrue: () => LONG_GATE,
      }),
  );

const velocityOf = (start: number): number =>
  Bool.match(start % STEPS_PER_BEAT === NONE, {
    onFalse: () => OFFBEAT_VELOCITY,
    onTrue: () => DOWNBEAT_VELOCITY,
  });

export const leadOf = (melody: readonly Placed[]): readonly Voiced[] =>
  pipe(
    melody,
    Arr.map((note): Voiced => ({
      track: "Lead",
      pitch: note.pitch,
      start: note.start,
      len: gateOf(note.len),
      vel: velocityOf(note.start),
    })),
  );
