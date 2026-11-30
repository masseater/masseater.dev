import { Array as Arr, Boolean as Bool, Option, pipe } from "effect";

import { BEATS_PER_BAR, STEPS_PER_BAR, STEPS_PER_BEAT } from "#/entities/song/index.ts";

import { isSilent, lowRoot } from "./chords.ts";
import type { Voiced } from "./score.ts";
import { segmentAt, silentAt } from "./segments.ts";
import type { Harmony, Segment } from "./segments.ts";
import { NONE, OCTAVE, ONE, TWO } from "./units.ts";

const ROOT_LEN = 1.7;
const OFFBEAT_LEN = 1.55;
const DOWNBEAT_VELOCITY = 118;
const BEAT_VELOCITY = 110;
const OFFBEAT_VELOCITY = 100;
const HANDOFF_GAP = 0.15;
const HANDOFF_TRIM = 0.3;
const HANDOFF_VELOCITY = 108;
const TAIL_LEN = 6;
const TAIL_VELOCITY = 100;

interface Pulse {
  readonly at: number;
  readonly up: number;
  readonly len: number;
  readonly vel: number;
}

interface Hit {
  readonly pitch: number;
  readonly start: number;
  readonly len: number;
  readonly vel: number;
}

const bassNote = (hit: Hit): Voiced => ({ track: "Bass", ...hit });

const pulsesOf = (beat: number): readonly Pulse[] => [
  {
    at: beat * STEPS_PER_BEAT,
    up: NONE,
    len: ROOT_LEN,
    vel: Bool.match(beat === NONE, {
      onFalse: () => BEAT_VELOCITY,
      onTrue: () => DOWNBEAT_VELOCITY,
    }),
  },
  { at: beat * STEPS_PER_BEAT + TWO, up: OCTAVE, len: OFFBEAT_LEN, vel: OFFBEAT_VELOCITY },
];

const handoffFrom = (harmony: Harmony, step: number): Option.Option<Segment> =>
  pipe(
    harmony.segments,
    Arr.findFirst(
      (segment) => segment.at > step && segment.at < step + TWO && !isSilent(segment.chord),
    ),
  );

const pulseNotes = (harmony: Harmony, step: number, pulse: Pulse): readonly Voiced[] => {
  if (silentAt(harmony, step)) {
    return [];
  }
  const pitch = lowRoot(segmentAt(harmony, step).chord.root) + pulse.up;
  return Option.match(handoffFrom(harmony, step), {
    onNone: () => [bassNote({ pitch, start: step, len: pulse.len, vel: pulse.vel })],
    onSome: (next) => [
      bassNote({ pitch, start: step, len: next.at - step - HANDOFF_GAP, vel: pulse.vel }),
      bassNote({
        pitch: lowRoot(next.chord.root) + OCTAVE,
        start: next.at,
        len: step + TWO - next.at - HANDOFF_TRIM,
        vel: HANDOFF_VELOCITY,
      }),
    ],
  });
};

const beatNotes = (harmony: Harmony, bar: number, beat: number): readonly Voiced[] =>
  pipe(
    pulsesOf(beat),
    Arr.flatMap((pulse) => pulseNotes(harmony, bar * STEPS_PER_BAR + pulse.at, pulse)),
  );

const barNotes = (harmony: Harmony, bar: number): readonly Voiced[] =>
  pipe(
    Arr.range(NONE, BEATS_PER_BAR - ONE),
    Arr.flatMap((beat) => beatNotes(harmony, bar, beat)),
  );

export const bassOf = (harmony: Harmony, bars: number): readonly Voiced[] => {
  const tail = pipe(
    Arr.last(harmony.segments),
    Option.map((segment) =>
      bassNote({
        pitch: lowRoot(segment.chord.root),
        start: harmony.end,
        len: TAIL_LEN,
        vel: TAIL_VELOCITY,
      }),
    ),
    Option.toArray,
  );
  return [
    ...pipe(
      Arr.range(NONE, bars - ONE),
      Arr.flatMap((bar) => barNotes(harmony, bar)),
    ),
    ...tail,
  ];
};
