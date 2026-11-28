import { vowelRecord } from "#/shared/lib/vowels.ts";
import type { Vowel } from "#/shared/lib/vowels.ts";

export interface Formants {
  readonly first: number;
  readonly second: number;
}

const CENTERS: readonly Formants[] = [
  { first: 780, second: 1250 },
  { first: 290, second: 2300 },
  { first: 330, second: 1350 },
  { first: 480, second: 1900 },
  { first: 480, second: 850 },
];

export const FORMANT_CENTERS: Readonly<Record<Vowel, Formants>> = vowelRecord(
  (_vowel, index) => CENTERS[index] ?? { first: Number.NaN, second: Number.NaN },
);

export interface LipSettings {
  readonly gate: number;
  readonly gain: number;
  readonly scale: number;
}

export const DEFAULT_SETTINGS: LipSettings = { gate: 0.012, gain: 1, scale: 1.15 };
