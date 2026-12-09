import { Array as Arr, Schema, pipe, Number as Num } from "effect";

import { STEPS_PER_BAR } from "#/song/index.ts";

import type { Plan } from "./plan.ts";
import { DRUM_PARTS, TRACKS } from "./score.ts";
import type { DrumPart, PlannedNote } from "./score.ts";
import { NONE, ONE } from "./units.ts";

/** @hime5 nembrook.render-medley.roll.roll-schema */
export const RollSchema = Schema.Struct({
  name: Schema.String,
  rows: Schema.Int,
  path: Schema.String,
});

export type Roll = typeof RollSchema.Type;

/** @hime5 nembrook.roll.min-rows */
const MIN_ROWS = 6;

/** @hime5 nembrook.roll.drum-width */
const DRUM_WIDTH = 0.08;

/** @hime5 nembrook.roll.min-width */
const MIN_WIDTH = 0.04;

/** @hime5 nembrook.roll.digits */
const DIGITS = 2;

/** @hime5 nembrook.roll.drum-rows */
const DRUM_ROWS: readonly DrumPart[] = Arr.reverse(DRUM_PARTS);

const rounded = (value: number): number => Num.round(value, DIGITS);

const rect = (box: Readonly<{ x: number; y: number; width: number }>): string =>
  `M${rounded(box.x)} ${box.y}h${rounded(box.width)}v${ONE}h${-rounded(box.width)}z`;

const pitched = (name: string, notes: readonly PlannedNote[]): Roll => {
  const pitches = pipe(
    notes,
    Arr.map((note) => note.pitch),
  );
  const high = Math.max(NONE, ...pitches);
  const low = Math.min(high, ...pitches);
  const rows = Math.max(MIN_ROWS, high - low + ONE);
  const path = pipe(
    notes,
    Arr.map((note) =>
      rect({
        x: note.start / STEPS_PER_BAR,
        y: high - note.pitch,
        width: Math.max(MIN_WIDTH, note.len / STEPS_PER_BAR),
      }),
    ),
    Arr.join(""),
  );
  return { name, rows, path };
};

const drums = (plan: Plan): Roll => ({
  name: "Drums",
  rows: DRUM_ROWS.length,
  path: pipe(
    plan.hits,
    Arr.map((hit) =>
      rect({
        x: hit.bar + hit.step / STEPS_PER_BAR,
        y: DRUM_ROWS.indexOf(hit.track),
        width: DRUM_WIDTH,
      }),
    ),
    Arr.join(""),
  ),
});

export const rollOf = (plan: Plan): readonly Roll[] => [
  ...pipe(
    TRACKS,
    Arr.map((track) => pitched(track, plan.notes[track])),
  ),
  drums(plan),
];
