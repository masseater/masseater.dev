import { Knobs } from "#/knobs.ts";
import { vowelRecord } from "#/vowels.ts";
import type { Vowel } from "#/vowels.ts";

/** @hime5 utsushimi.vowels.formants */
export interface Formants {
  readonly first: number;
  readonly second: number;
}

/** @hime5 utsushimi.vowels.centers */
const CENTERS: readonly Formants[] = [
  { first: 780, second: 1250 },
  { first: 290, second: 2300 },
  { first: 330, second: 1350 },
  { first: 480, second: 1900 },
  { first: 480, second: 850 },
];

/** @hime5 utsushimi.vowels.formant-centers */
export const FORMANT_CENTERS: Readonly<Record<Vowel, Formants>> = vowelRecord(
  (_vowel, index) => CENTERS[index] ?? { first: Number.NaN, second: Number.NaN },
);

/** @hime5 utsushimi.sync-lips.vowels.centers */
export type Centers = Readonly<Record<string, Formants>>;

/** @hime5 utsushimi.vowels.lip-settings */
export interface LipSettings {
  readonly gate: number;
  readonly gain: number;
  readonly scale: number;
  readonly centers: Centers;
}

/** @hime5 utsushimi.vowels.default-settings */
export const DEFAULT_SETTINGS: LipSettings = { gate: 0.012, gain: 1, scale: 1.15, centers: {} };

/** @hime5 utsushimi.vowels.lip-knob-by-name */
export const LIP_KNOB = { gate: "gate", gain: "gain", scale: "scale" } as const;

const LIP_KNOBS = [LIP_KNOB.gate, LIP_KNOB.gain, LIP_KNOB.scale] as const;

export type LipKnob = (typeof LIP_KNOBS)[number];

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
