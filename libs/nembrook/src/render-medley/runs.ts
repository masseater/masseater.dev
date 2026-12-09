import { Array as Arr, Boolean as Bool, Option, pipe } from "effect";

import { STEPS_PER_BAR } from "#/song/index.ts";

import { pool } from "./chords.ts";
import { roundStep, TRACK } from "./score.ts";
import type { Voiced } from "./score.ts";
import type { Section } from "./sections.ts";
import { chordAt, silentAt } from "./segments.ts";
import type { Harmony } from "./segments.ts";
import { NONE, ONE, TWO } from "./units.ts";

/** @hime5 nembrook.runs.run-low */
const RUN_LOW = 60;

/** @hime5 nembrook.runs.run-high */
const RUN_HIGH = 91;

/** @hime5 nembrook.runs.fill-low */
const FILL_LOW = 72;

/** @hime5 nembrook.runs.run-len */
const RUN_LEN = 0.42;

/** @hime5 nembrook.runs.run-base */
const RUN_BASE = 70;

/** @hime5 nembrook.runs.run-start */
const RUN_START = 82;

/** @hime5 nembrook.runs.run-rise */
const RUN_RISE = 2;

/** @hime5 nembrook.runs.fill-accent */
const FILL_ACCENT = 92;

/** @hime5 nembrook.runs.accent-period */
const ACCENT_PERIOD = 8;

/** @hime5 nembrook.runs.long-run */
const LONG_RUN = 16;

/** @hime5 nembrook.runs.short-run */
const SHORT_RUN = 8;

/** @hime5 nembrook.runs.lead-long */
const LEAD_LONG = 8;

/** @hime5 nembrook.runs.lead-short */
const LEAD_SHORT = 4;

/** @hime5 nembrook.runs.big-section */
const BIG_SECTION = 8;

/** @hime5 nembrook.runs.fill-half */
const FILL_HALF = 8;

/** @hime5 nembrook.runs.fill-steps */
const FILL_STEPS = 32;

/** @hime5 nembrook.runs.fill-top */
const FILL_TOP = 7;

/** @hime5 nembrook.render-medley.runs.run-context */
export interface RunContext {
  readonly harmony: Harmony;
  readonly sections: readonly Section[];
  readonly hot: ReadonlySet<number>;
  readonly bars: number;
}

const runNote = (pitch: number, start: number, vel: number): Voiced => ({
  track: TRACK.run,
  pitch,
  start,
  len: RUN_LEN,
  vel,
});

const runUp = (harmony: Harmony, from: number, count: number): readonly Voiced[] =>
  pipe(
    Arr.range(NONE, count - ONE),
    Arr.flatMap((index) => {
      const start = from + index / TWO;
      if (start < NONE || silentAt(harmony, start)) {
        return [];
      }
      const pitches = pool(chordAt(harmony, start), RUN_LOW, RUN_HIGH);
      const slot = Math.round((index * (pitches.length - ONE)) / Math.max(ONE, count - ONE));
      return pipe(
        pitches,
        Arr.get(slot),
        Option.map((pitch) => runNote(pitch, start, RUN_START + index * RUN_RISE)),
        Option.toArray,
      );
    }),
  );

const sectionRuns = (harmony: Harmony, section: Section): readonly Voiced[] => [
  ...Bool.match(section.at > NONE, {
    onFalse: () => [],
    onTrue: () => runUp(harmony, section.at * STEPS_PER_BAR - LEAD_LONG, LONG_RUN),
  }),
  ...Bool.match(section.bars >= BIG_SECTION, {
    onFalse: () => [],
    onTrue: () => runUp(harmony, (section.at + LEAD_SHORT) * STEPS_PER_BAR - LEAD_SHORT, SHORT_RUN),
  }),
];

const fillIndex = (index: number): number => {
  const folded = index % STEPS_PER_BAR;
  return Bool.match(folded < FILL_HALF, {
    onFalse: () => STEPS_PER_BAR - ONE - folded,
    onTrue: () => folded,
  });
};

const fillNotes = (harmony: Harmony, taken: ReadonlySet<number>, bar: number): readonly Voiced[] =>
  pipe(
    Arr.range(NONE, FILL_STEPS - ONE),
    Arr.flatMap((index) => {
      const start = bar * STEPS_PER_BAR + index / TWO;
      if (silentAt(harmony, start) || taken.has(roundStep(start))) {
        return [];
      }
      const pitches = pool(chordAt(harmony, start), FILL_LOW, RUN_HIGH);
      const slot = Math.min(
        pitches.length - ONE,
        Math.round((fillIndex(index) * (pitches.length - ONE)) / FILL_TOP),
      );
      return pipe(
        pitches,
        Arr.get(slot),
        Option.map((pitch) =>
          runNote(
            pitch,
            start,
            Bool.match(index % ACCENT_PERIOD === NONE, {
              onFalse: () => RUN_BASE,
              onTrue: () => FILL_ACCENT,
            }),
          ),
        ),
        Option.toArray,
      );
    }),
  );

export const runsOf = (context: RunContext, end: number): readonly Voiced[] => {
  const lead = [
    ...pipe(
      context.sections,
      Arr.flatMap((section) => sectionRuns(context.harmony, section)),
    ),
    ...runUp(context.harmony, end - LEAD_LONG, LONG_RUN),
  ];
  const taken = new Set(
    pipe(
      lead,
      Arr.map((note) => roundStep(note.start)),
    ),
  );
  const fills = pipe(
    Arr.range(NONE, context.bars - ONE),
    Arr.filter((bar) => context.hot.has(bar)),
    Arr.flatMap((bar) => fillNotes(context.harmony, taken, bar)),
  );
  return [...lead, ...fills];
};
