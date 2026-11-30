import { Array as Arr, Boolean as Bool, pipe } from "effect";

import { STEPS_PER_BAR, STEPS_PER_BEAT } from "#/entities/song/index.ts";

import { isSilent, voice } from "./chords.ts";
import type { PlanChord } from "./chords.ts";
import type { Track, Voiced } from "./score.ts";
import type { Harmony, Segment } from "./segments.ts";
import { ONE, TWO } from "./units.ts";

const PAD_LOW = 55;
const STAB_LOW = 63;
const TAIL_PAD_LOW = 52;
const TAIL_STAB_LOW = 64;
const MIN_TONES = 2;
const PAD_VELOCITY = 92;
const PAD_TRIM = 0.3;
const STAB_LEN = 1.3;
const STAB_ACCENT = 108;
const STAB_VELOCITY = 100;
const ACCENT_PERIOD = 8;
const TAIL_PAD_LEN = 7;
const TAIL_PAD_VELOCITY = 84;
const TAIL_STAB_LEN = 3;
const TAIL_STAB_VELOCITY = 96;

const chordNotes = (
  chord: PlanChord,
  track: Track,
  shape: {
    readonly low: number;
    readonly start: number;
    readonly len: number;
    readonly vel: number;
  },
): readonly Voiced[] =>
  pipe(
    voice(chord, shape.low),
    Arr.map((pitch) => ({ track, pitch, start: shape.start, len: shape.len, vel: shape.vel })),
  );

const nextBar = (step: number): number => (Math.floor(step / STEPS_PER_BAR) + ONE) * STEPS_PER_BAR;

const holdStarts = (segment: Segment): readonly number[] => {
  const starts: number[] = [];
  for (let step = segment.at; step < segment.at + segment.len; step = nextBar(step)) {
    starts.push(step);
  }
  return starts;
};

const holds = (segment: Segment): readonly Voiced[] =>
  pipe(
    holdStarts(segment),
    Arr.flatMap((start) =>
      chordNotes(segment.chord, "Pad", {
        low: PAD_LOW,
        start,
        len: Math.min(segment.at + segment.len, nextBar(start)) - start - PAD_TRIM,
        vel: PAD_VELOCITY,
      }),
    ),
  );

const stabs = (segment: Segment): readonly Voiced[] =>
  pipe(
    Arr.range(segment.at, segment.at + segment.len - ONE),
    Arr.filter((step) => step % STEPS_PER_BEAT === TWO),
    Arr.flatMap((step) =>
      chordNotes(segment.chord, "Stab", {
        low: STAB_LOW,
        start: step,
        len: STAB_LEN,
        vel: Bool.match(step % ACCENT_PERIOD === TWO, {
          onFalse: () => STAB_VELOCITY,
          onTrue: () => STAB_ACCENT,
        }),
      }),
    ),
  );

const tail = (segment: Segment): readonly Voiced[] => [
  ...chordNotes(segment.chord, "Pad", {
    low: TAIL_PAD_LOW,
    start: segment.at,
    len: TAIL_PAD_LEN,
    vel: TAIL_PAD_VELOCITY,
  }),
  ...chordNotes(segment.chord, "Stab", {
    low: TAIL_STAB_LOW,
    start: segment.at,
    len: TAIL_STAB_LEN,
    vel: TAIL_STAB_VELOCITY,
  }),
];

const segmentNotes = (harmony: Harmony, segment: Segment): readonly Voiced[] => {
  if (isSilent(segment.chord) || segment.chord.pcs.length < MIN_TONES) {
    return [];
  }
  if (segment.at >= harmony.end) {
    return tail(segment);
  }
  return [...holds(segment), ...stabs(segment)];
};

export const padOf = (harmony: Harmony): readonly Voiced[] =>
  pipe(
    harmony.segments,
    Arr.flatMap((segment) => segmentNotes(harmony, segment)),
  );
