import { Array as Arr } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { PITCH_CLASSES, pitchClass } from "#/song/index.ts";

import { lowRoot, pool, voice } from "./chords.ts";
import type { PlanChord } from "./chords.ts";

/** @hime5 nembrook.chords.test.tonic */
const TONIC = 0;

/** @hime5 nembrook.chords.test.e-flat */
const E_FLAT = 3;

/** @hime5 nembrook.chords.test.one */
const ONE = 1;

/** @hime5 nembrook.chords.test.fifth */
const FIFTH = 7;

/** @hime5 nembrook.chords.test.g-3 */
const G_3 = 55;

/** @hime5 nembrook.chords.test.c-4 */
const C_4 = 60;

/** @hime5 nembrook.chords.test.e-flat-4 */
const E_FLAT_4 = 63;

/** @hime5 nembrook.chords.test.g-4 */
const G_4 = 67;

/** @hime5 nembrook.chords.test.c-5 */
const C_5 = 72;

/** @hime5 nembrook.chords.test.bass-low */
const BASS_LOW = 28;

/** @hime5 nembrook.chords.test.bass-high */
const BASS_HIGH = 39;

/** @hime5 nembrook.chords.test.c-minor */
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
