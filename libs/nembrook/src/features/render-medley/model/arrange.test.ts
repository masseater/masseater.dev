import { Array as Arr, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { STEPS_PER_BEAT } from "#/entities/song/index.ts";

import { BARS, design, songs } from "./arrange.test.support.ts";
import { arrange } from "./arrange.ts";
import { TRACKS } from "./score.ts";

const NONE = 0;
const ONE = 1;
const TWO = 2;
const END_CYMBAL = 70;

describe("arranging a medley from whole songs", () => {
  const arranged = arrange(design(), songs());
  const { plan } = arranged;

  it("passes its own gate with no semitone clash", () => {
    expect(arranged.problems).toStrictEqual([]);
    expect(plan.gate.clashes).toBe(NONE);
  });

  it("puts the kick on beat 1 and the snare on beat 2 of every bar", () => {
    for (const bar of Arr.range(NONE, BARS - ONE)) {
      const here = pipe(
        plan.hits,
        Arr.filter((hit) => hit.bar === bar),
      );
      expect(here).toContainEqual(expect.objectContaining({ track: "Kick", step: NONE }));
      expect(here).toContainEqual(
        expect.objectContaining({ track: "Snare", step: STEPS_PER_BEAT }),
      );
    }
  });

  it("keeps every note on the 32nd grid with a length and a pitch", () => {
    for (const track of TRACKS) {
      for (const note of plan.notes[track]) {
        expect(note.start * TWO).toBe(Math.round(note.start * TWO));
        expect(note.len).toBeGreaterThan(NONE);
        expect(note.pitch).toBeGreaterThan(NONE);
      }
    }
  });

  it("writes the same plan twice", () => {
    expect(arrange(design(), songs()).plan).toStrictEqual(plan);
  });

  it("counts the final bar as one past the end", () => {
    expect(plan.endBar).toBe(BARS);
    expect(plan.bars).toBe(BARS + ONE);
    expect(plan.hits).toContainEqual({ track: "Cymbal", bar: BARS, step: NONE, vel: END_CYMBAL });
  });

  it("refuses sections that leave a gap", () => {
    const gapped = { ...design(), bars: BARS + TWO };
    expect(() => arrange(gapped, songs())).toThrow("ends at");
  });
});

describe("the counter line of a guest block", () => {
  const { plan } = arrange(design(), songs());

  it("starts no earlier than the guest block", () => {
    const starts = pipe(
      plan.notes.Counter,
      Arr.map((note) => note.start),
    );
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(TWO * STEPS_PER_BEAT * STEPS_PER_BEAT);
    expect(plan.layers).toHaveLength(ONE);
  });
});
