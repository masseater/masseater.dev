import { Array as Arr, pipe } from "effect";

import { ONE, TWO, ZERO } from "#/shared/lib/consts.ts";
import { VOWELS, vowelRecord } from "#/shared/lib/vowels.ts";
import type { Vowel, VowelWeights } from "#/shared/lib/vowels.ts";

import type { Analysis } from "./analyse.ts";
import { FORMANT_CENTERS } from "./vowels.ts";
import type { Formants, LipSettings } from "./vowels.ts";

const TRACK = {
  levelSpan: 9,
  breath: 3000,
  voicedLevel: 0.02,
  rise: 0.03,
  fall: 0.075,
  voicedTime: 0.05,
  formantFollow: 0.5,
  spread: 0.2,
  floor: 1e-6,
  weightTime: 0.05,
};

const sum = (values: readonly number[]): number => {
  let total = ZERO;
  for (const value of values) {
    total += value;
  }
  return total;
};

export interface LipState {
  readonly volume: number;
  readonly voiced: number;
  readonly weights: VowelWeights;
  readonly first: number;
  readonly second: number;
}

const ease = (time: number, dt: number): number => ONE - Math.exp(-dt / time);

const followFormant = (current: number, measured: number): number => {
  if (current === ZERO) {
    return measured;
  }
  return current + (measured - current) * TRACK.formantFollow;
};

const closeness = (measured: Formants, center: Formants): number => {
  const along = Math.log(measured.first / center.first);
  const across = Math.log(measured.second / center.second);
  return (
    Math.exp(-(along * along + across * across) / (TWO * TRACK.spread * TRACK.spread)) + TRACK.floor
  );
};

export class VowelTracker {
  readonly #settings: LipSettings;
  #volume = ZERO;
  #voiced = ZERO;
  #first = ZERO;
  #second = ZERO;
  readonly #weights: Record<Vowel, number> = vowelRecord(() => ZERO);

  public constructor(settings: LipSettings) {
    this.#settings = settings;
  }

  public get state(): LipState {
    return {
      volume: this.#volume,
      voiced: this.#voiced,
      weights: { ...this.#weights },
      first: this.#first,
      second: this.#second,
    };
  }

  public read(analysis: Analysis, dt: number): LipState {
    const level = this.#level(analysis.rms);
    const speaking =
      analysis.first > ZERO && analysis.second > ZERO && analysis.crossings < TRACK.breath;
    const time = this.#volumeTime(level);
    this.#volume += (level - this.#volume) * ease(time, dt);
    const voicedNow = speaking && level > TRACK.voicedLevel;
    this.#voiced += (Number(voicedNow) - this.#voiced) * ease(TRACK.voicedTime, dt);
    if (voicedNow) {
      this.#follow(analysis, dt);
    }
    return this.state;
  }

  #level(rms: number): number {
    const { gate, gain } = this.#settings;
    return Math.min(ONE, Math.max(ZERO, (rms - gate) / (gate * TRACK.levelSpan)) * gain);
  }

  #volumeTime(level: number): number {
    if (level > this.#volume) {
      return TRACK.rise;
    }
    return TRACK.fall;
  }

  #follow(analysis: Analysis, dt: number): void {
    this.#first = followFormant(this.#first, analysis.first);
    this.#second = followFormant(this.#second, analysis.second);
    const raw = this.#closeness();
    const total = sum(raw);
    const ratio = ease(TRACK.weightTime, dt);
    for (const [index, vowel] of VOWELS.entries()) {
      const share = (raw[index] ?? ZERO) / total;
      this.#weights[vowel] += (share - this.#weights[vowel]) * ratio;
    }
  }

  #closeness(): readonly number[] {
    const measured = { first: this.#first, second: this.#second };
    return pipe(
      VOWELS,
      Arr.map((vowel) => closeness(measured, this.#center(vowel))),
    );
  }

  #center(vowel: Vowel): Formants {
    const { first, second } = FORMANT_CENTERS[vowel];
    return { first: first * this.#settings.scale, second: second * this.#settings.scale };
  }
}
