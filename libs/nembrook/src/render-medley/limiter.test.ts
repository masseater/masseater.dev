import { describe, expect, it } from "vite-plus/test";

import { MASTER_LIMITER, limit } from "./limiter.ts";
import type { LimiterSettings } from "./limiter.ts";

/** @hime5 nembrook.limiter.test.length */
const LENGTH = 4000;

/** @hime5 nembrook.limiter.test.none */
const NONE = 0;

/** @hime5 nembrook.limiter.test.settings */
const SETTINGS: LimiterSettings = { gain: 1.8, ceiling: 0.85, lookahead: 441 };

/** @hime5 nembrook.limiter.test.loud */
const LOUD = 0.9;

/** @hime5 nembrook.limiter.test.quiet */
const QUIET = 0.1;

/** @hime5 nembrook.limiter.test.spike */
const SPIKE = 1;

/** @hime5 nembrook.limiter.test.spike-at */
const SPIKE_AT = 2000;

/** @hime5 nembrook.limiter.test.tolerance */
const TOLERANCE = 1e-6;

/** @hime5 nembrook.limiter.test.digits */
const DIGITS = 5;

const flat = (level: number): Float32Array<ArrayBuffer> => new Float32Array(LENGTH).fill(level);

const peakOf = (channel: Float32Array): number => {
  let peak = NONE;
  for (const value of channel) {
    peak = Math.max(peak, Math.abs(value));
  }
  return peak;
};

describe("the look-ahead limiter", () => {
  it("keeps every sample under the ceiling, even for a lone spike", () => {
    const spiked = flat(QUIET);
    spiked[SPIKE_AT] = SPIKE;
    const [left, right] = limit([spiked, flat(LOUD)], SETTINGS);

    expect(peakOf(left)).toBeLessThanOrEqual(SETTINGS.ceiling + TOLERANCE);
    expect(peakOf(right)).toBeLessThanOrEqual(SETTINGS.ceiling + TOLERANCE);
  });

  it("only applies the make-up gain when nothing reaches the ceiling", () => {
    const [left] = limit([flat(QUIET), flat(QUIET)], SETTINGS);

    expect(left[LENGTH - SPIKE]).toBeCloseTo(QUIET * SETTINGS.gain, DIGITS);
  });

  it("keeps the length of the signal", () => {
    const [left, right] = limit([flat(LOUD), flat(LOUD)], MASTER_LIMITER);

    expect(left).toHaveLength(LENGTH);
    expect(right).toHaveLength(LENGTH);
  });
});
