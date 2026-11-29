import { Knobs } from "#/shared/lib/knobs.ts";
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

export type Centers = Readonly<Record<string, Formants>>;

export interface LipSettings {
  readonly gate: number;
  readonly gain: number;
  readonly scale: number;
  readonly centers: Centers;
}

export const DEFAULT_SETTINGS: LipSettings = { gate: 0.012, gain: 1, scale: 1.15, centers: {} };

export type LipKnob = "gate" | "gain" | "scale";

export class LipControls implements LipSettings {
  public readonly knobs: Knobs<LipKnob>;
  #centers: Centers;

  public constructor(saved: LipSettings) {
    this.knobs = new Knobs<LipKnob>({ gate: saved.gate, gain: saved.gain, scale: saved.scale });
    this.#centers = saved.centers;
  }

  public get gate(): number {
    return this.knobs.values.gate;
  }

  public get gain(): number {
    return this.knobs.values.gain;
  }

  public get scale(): number {
    return this.knobs.values.scale;
  }

  public get centers(): Centers {
    return this.#centers;
  }

  public readonly learn = (vowel: Vowel, formants: Formants): void => {
    this.#centers = { ...this.#centers, [vowel]: formants };
  };

  public readonly forget = (): void => {
    this.#centers = {};
  };
}
