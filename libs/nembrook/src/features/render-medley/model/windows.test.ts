import { isDeepStrictEqual } from "node:util";

import { Array as Arr, Boolean as Bool, Number as Num, Option, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { STEPS_PER_BAR } from "#/entities/song/index.ts";

import { design, songs } from "./arrange.test.support.ts";
import { arrange } from "./arrange.ts";
import type { Plan } from "./plan.ts";
import { cutOf, sampleAt, windowPlan, windowsOf } from "./windows.ts";

const NONE = 0;
const ONE = 1;
const TWO = 2;
const SPREAD_BARS = 24;
const EDITED_BAR = 13;

const long = (): Plan => {
  const { plan } = arrange(design(), songs());
  const spread = pipe(
    Arr.range(NONE, SPREAD_BARS - ONE),
    Arr.map((bar) => ({
      pitch: pipe(
        Arr.head(plan.notes.Lead),
        Option.match({ onNone: () => NONE, onSome: (note) => note.pitch }),
      ),
      start: bar * STEPS_PER_BAR,
      len: TWO,
      vel: 100,
    })),
  );
  return { ...plan, bars: SPREAD_BARS, notes: { ...plan.notes, Lead: spread } };
};

const edited = (plan: Plan, bar: number): Plan => ({
  ...plan,
  notes: {
    ...plan.notes,
    Lead: pipe(
      plan.notes.Lead,
      Arr.map((note) =>
        Bool.match(note.start === bar * STEPS_PER_BAR, {
          onFalse: () => note,
          onTrue: () => ({
            pitch: note.pitch + TWO,
            start: note.start,
            len: note.len,
            vel: note.vel,
          }),
        }),
      ),
    ),
  },
});

describe("windows of a plan", () => {
  const plan = long();

  it("tile the audio from the first bar to the end without a gap", () => {
    const windows = windowsOf(plan);
    const bodies = pipe(
      windows,
      Arr.map((window) => cutOf(plan, window).body),
    );

    expect(Num.sumAll(bodies)).toBe(sampleAt(plan, plan.bars));
  });

  it("change only where an edited note reaches", () => {
    const windows = windowsOf(plan);
    const before = pipe(
      windows,
      Arr.map((window) => windowPlan(plan, window)),
    );
    const after = pipe(
      windows,
      Arr.map((window) => windowPlan(edited(plan, EDITED_BAR), window)),
    );
    const changed = pipe(
      Arr.zip(before, after),
      Arr.map(([old, now]) => !isDeepStrictEqual(old, now)),
    );

    expect(pipe(changed, Arr.filter(Boolean)).length).toBeLessThanOrEqual(TWO);
    expect(changed[NONE]).toBe(false);
    expect(Arr.last(changed)).toStrictEqual(Option.some(false));
  });
});
