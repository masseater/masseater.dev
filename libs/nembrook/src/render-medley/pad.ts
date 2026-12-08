import { Array as Arr, Boolean as Bool, pipe } from "effect";

import { STEPS_PER_BAR, STEPS_PER_BEAT } from "#/song/index.ts";

import { isSilent, voice } from "./chords.ts";
import type { PlanChord } from "./chords.ts";
import type { Track, Voiced } from "./score.ts";
import { TRACK } from "./score.ts";
import type { Harmony, Segment } from "./segments.ts";
import { ONE, TWO } from "./units.ts";

/** @hime5 nembrook.pad.pad-low */
const PAD_LOW = 55;

/** @hime5 nembrook.pad.stab-low */
const STAB_LOW = 63;

/** @hime5 nembrook.pad.tail-pad-low */
const TAIL_PAD_LOW = 52;

/** @hime5 nembrook.pad.tail-stab-low */
const TAIL_STAB_LOW = 64;

/** @hime5 nembrook.pad.min-tones */
const MIN_TONES = 2;

/** @hime5 nembrook.pad.pad-velocity */
const PAD_VELOCITY = 92;

/** @hime5 nembrook.pad.pad-trim */
const PAD_TRIM = 0.3;

/** @hime5 nembrook.pad.stab-len */
const STAB_LEN = 1.3;

/** @hime5 nembrook.pad.stab-accent */
const STAB_ACCENT = 108;

/** @hime5 nembrook.pad.stab-velocity */
const STAB_VELOCITY = 100;

/** @hime5 nembrook.pad.accent-period */
const ACCENT_PERIOD = 8;

/** @hime5 nembrook.pad.tail-pad-len */
const TAIL_PAD_LEN = 7;

/** @hime5 nembrook.pad.tail-pad-velocity */
const TAIL_PAD_VELOCITY = 84;

/** @hime5 nembrook.pad.tail-stab-len */
const TAIL_STAB_LEN = 3;

/** @hime5 nembrook.pad.tail-stab-velocity */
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
      chordNotes(segment.chord, TRACK.pad, {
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
      chordNotes(segment.chord, TRACK.stab, {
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
  ...chordNotes(segment.chord, TRACK.pad, {
    low: TAIL_PAD_LOW,
    start: segment.at,
    len: TAIL_PAD_LEN,
    vel: TAIL_PAD_VELOCITY,
  }),
  ...chordNotes(segment.chord, TRACK.stab, {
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
