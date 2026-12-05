import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Order, Number as Numeric } from "effect";

import { VOWELS } from "#/shared/lib/vowels.ts";
import type { Vowel } from "#/shared/lib/vowels.ts";

import { analyseFrame } from "./analyse.ts";
import { VowelTracker } from "./tracker.ts";
import { DEFAULT_SETTINGS, FORMANT_CENTERS } from "./vowels.ts";

const SAMPLE_RATE = 48_000;
const FRAME = 2048;
const PITCH = 130;
const BANDWIDTH = 90;
const LOUDNESS = 0.2;
const FRAMES = 30;
const FRAMES_PER_SECOND = 60;
const SECOND = 1;
const FRAME_SECONDS = SECOND / FRAMES_PER_SECOND;
const NONE = 0;
const STEP = 1;
const PREVIOUS = 1;
const BEFORE_PREVIOUS = 2;
const POLE = 2;

const resonate = (input: Float64Array, frequency: number): Float64Array => {
  const radius = Math.exp((-Math.PI * BANDWIDTH) / SAMPLE_RATE);
  const angle = (POLE * Math.PI * frequency) / SAMPLE_RATE;
  const output = new Float64Array(input.length);
  for (let index = NONE; index < input.length; index += STEP) {
    output[index] =
      (input[index] ?? NONE) +
      POLE * radius * Math.cos(angle) * (output[index - PREVIOUS] ?? NONE) -
      radius * radius * (output[index - BEFORE_PREVIOUS] ?? NONE);
  }
  return output;
};

const voiced = (vowel: Vowel, offset: number): Float32Array => {
  const pulses = new Float64Array(FRAME);
  const period = Math.round(SAMPLE_RATE / PITCH);
  for (let index = NONE; index < FRAME; index += STEP) {
    pulses[index] = Number((index + offset) % period === NONE);
  }
  const center = FORMANT_CENTERS[vowel];
  const shaped = resonate(
    resonate(pulses, center.first * DEFAULT_SETTINGS.scale),
    center.second * DEFAULT_SETTINGS.scale,
  );
  const peak = Arr.match(Arr.map([...shaped], Math.abs), {
    onEmpty: () => Number.NEGATIVE_INFINITY,
    onNonEmpty: Arr.max(Numeric.Order),
  });
  return Float32Array.from(shaped, (value) => (value / peak) * LOUDNESS);
};

const strongest = (vowel: Vowel): Vowel => {
  const tracker = new VowelTracker(DEFAULT_SETTINGS);
  for (let frame = NONE; frame < FRAMES; frame += STEP) {
    tracker.read(
      analyseFrame({
        samples: voiced(vowel, frame * FRAME),
        sampleRate: SAMPLE_RATE,
        gate: DEFAULT_SETTINGS.gate,
      }),
      FRAME_SECONDS,
    );
  }
  const { weights } = tracker.state;
  return Arr.max(
    VOWELS,
    Order.mapInput(Order.Number, (candidate: Vowel) => weights[candidate]),
  );
};

describe("the vowel tracker", () => {
  it.each(VOWELS)("hears %s in a voice shaped by its formants", (vowel) => {
    expect(strongest(vowel)).toBe(vowel);
  });

  it("stays closed on silence", () => {
    const tracker = new VowelTracker(DEFAULT_SETTINGS);
    const state = tracker.read(
      analyseFrame({
        samples: new Float32Array(FRAME),
        sampleRate: SAMPLE_RATE,
        gate: DEFAULT_SETTINGS.gate,
      }),
      FRAME_SECONDS,
    );

    expect(state.volume).toBe(NONE);
    expect(state.voiced).toBe(NONE);
  });
});
