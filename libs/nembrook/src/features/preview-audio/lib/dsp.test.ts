import { describe, expect, it } from "vite-plus/test";

import { count } from "#/shared/lib/tally.ts";

import { cutSamples, pitchRatio } from "./dsp.ts";

const RATE = 44_100;
const TONE = { hertz: 440, seconds: 2 } as const;
const CUT = { sec: 0.5, seconds: 0.5, tempo: 1, shift: 0 } as const;
const OCTAVE_UP = { ...CUT, shift: 12 } as const;
const FASTER = { shift: 0, tempo: 2 } as const;
const EXPECTED = {
  length: 22_050,
  middle: 11_025,
  crossings: 220,
  doubled: 440,
  slack: 12,
} as const;
const NONE = 0;
const ONE = 1;
const HALF = 0.5;
const DOUBLE = 2;
const PRECISION = 5;

const sine = new Float32Array(RATE * TONE.seconds).map(
  (zero, index) => zero + Math.sin((DOUBLE * Math.PI * TONE.hertz * index) / RATE),
);

const risingCrossings = (samples: Float32Array): number =>
  count(samples.length - ONE)(
    (index) => (samples[index] ?? NONE) < NONE && (samples[index + ONE] ?? NONE) >= NONE,
  );

describe("cutting audio", () => {
  it("cuts the asked span and fades its two ends", () => {
    const cut = cutSamples({ data: sine, sampleRate: RATE, cut: CUT });

    expect(cut).toHaveLength(EXPECTED.length);
    expect(cut[NONE]).toBe(NONE);
    expect(cut[EXPECTED.middle]).toBeCloseTo(
      sine[EXPECTED.length + EXPECTED.middle] ?? NONE,
      PRECISION,
    );
    expect(Math.abs(risingCrossings(cut) - EXPECTED.crossings)).toBeLessThanOrEqual(ONE);
  });

  it("keeps the length and doubles the frequency an octave up", () => {
    const cut = cutSamples({ data: sine, sampleRate: RATE, cut: OCTAVE_UP });

    expect(cut).toHaveLength(EXPECTED.length);
    expect(Math.abs(risingCrossings(cut) - EXPECTED.doubled)).toBeLessThanOrEqual(EXPECTED.slack);
  });

  it("lowers the pitch first when the clip is played faster", () => {
    expect(pitchRatio(FASTER)).toBe(HALF);
  });
});
