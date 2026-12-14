import { isDeepStrictEqual } from "node:util";

import { Array as Arr, Boolean as Bool, Number as Num, Option, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { STEPS_PER_BAR } from "#/song/index.ts";
import type { SongData } from "#/song/index.ts";

import { arrange } from "./arrange.ts";
import type { Design } from "./design.ts";
import { BARS, ROOTS, SONG_KEYS } from "./medley.test.fixture.ts";
import type { Plan } from "./plan.ts";
import { cutOf, sampleAt, windowPlan, windowsOf } from "./windows.ts";

/** @hime5 nembrook.windows.test.none */
const NONE = 0;

/** @hime5 nembrook.windows.test.one */
const ONE = 1;

const design = (): Design => ({
  bpm: 170,
  bars: BARS,
  blocks: [
    { layer: 0, song: "first", srcBar: 0, bars: 4, at: 0, shift: 0 },
    { layer: 0, song: "second", srcBar: 8, bars: 4, at: 4, shift: -2 },
    { layer: 1, song: "third", srcBar: 16, bars: 4, at: 2, shift: 3 },
  ],
});

const songs = (): ReadonlyMap<string, SongData> =>
  new Map(
    pipe(
      SONG_KEYS,
      Arr.map((key) => [key, tune({ key, root: ROOTS[key] })] as const),
    ),
  );

/** @hime5 nembrook.windows.test.two */
const TWO = 2;

/** @hime5 nembrook.windows.test.spread-bars */
const SPREAD_BARS = 24;

/** @hime5 nembrook.windows.test.edited-bar */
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
