import { Array as Arr } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { PITCH_CLASSES, pitchClass } from "#/entities/song/index.ts";

import { lowRoot, pool, voice } from "./chords.ts";
import type { PlanChord } from "./chords.ts";

const TONIC = 0;
const E_FLAT = 3;
const ONE = 1;
const FIFTH = 7;
const G_3 = 55;
const C_4 = 60;
const E_FLAT_4 = 63;
const G_4 = 67;
const C_5 = 72;
const BASS_LOW = 28;
const BASS_HIGH = 39;
const C_MINOR: PlanChord = { name: "Cm", root: TONIC, bass: TONIC, pcs: [TONIC, E_FLAT, FIFTH] };

describe("chord voicings", () => {
  it("puts every bass root in one octave that keeps its pitch class", () => {
    for (const pc of Arr.range(TONIC, PITCH_CLASSES - ONE)) {
      const pitch = lowRoot(pc);

      expect(pitch).toBeGreaterThanOrEqual(BASS_LOW);
      expect(pitch).toBeLessThanOrEqual(BASS_HIGH);
      expect(pitchClass(pitch)).toBe(pc);
    }
  });

  it("stacks the chord tones upward from the floor", () => {
    expect(voice(C_MINOR, G_3)).toStrictEqual([G_3, C_4, E_FLAT_4]);
  });

  it("lists every chord tone inside a range", () => {
    expect(pool(C_MINOR, C_4, C_5)).toStrictEqual([C_4, E_FLAT_4, G_4, C_5]);
  });
});
