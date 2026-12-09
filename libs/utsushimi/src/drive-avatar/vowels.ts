import { Option, Record as Rec, pipe } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import type { AvatarSpec, Params, VowelShape } from "#/rig/index.ts";
import { VOWELS, vowelRecord } from "#/vowels.ts";
import type { Vowel, VowelWeights } from "#/vowels.ts";

import SHAPES from "./vowel-shapes.json" with { type: "json" };

/** @hime5 utsushimi.vowels.shape-targets */
export const SHAPE_TARGETS = {
  open: "mouthOpen",
  width: "mouthWidth",
  offset: "mouthY",
  lift: "mouthLift",
  round: "mouthRound",
  top: "mouthTop",
  point: "mouthPoint",
  teeth: "mouthTeeth",
} as const;

export type ShapeKey = keyof typeof SHAPE_TARGETS;

/** @hime5 utsushimi.vowels.mouth-targets */
export type MouthTargets = Readonly<Record<ShapeKey, number>>;

/** @hime5 utsushimi.vowels.shape */
type Shape = Readonly<Record<ShapeKey, number>>;

/** @hime5 utsushimi.vowels.voice */
const VOICE = {
  power: 0.55,
  breathy: 0.55,
  quiet: 1e-3,
  restOpen: 0.6,
  talkFrom: 0.02,
  talkTo: 0.22,
  openGain: 1.15,
};

/** @hime5 utsushimi.drive-avatar.vowels.voice */
export interface Voice {
  readonly weights: VowelWeights;
  readonly volume: number;
}

/** @hime5 utsushimi.vowels.vowel-input */
export interface VowelInput {
  readonly weights: VowelWeights;
  readonly volume: number;
  readonly voiced: number;
  readonly loud: Option.Option<number>;
}

const shapeOf = (spec: AvatarSpec, vowel: Vowel): Shape => {
  const given = pipe(
    Option.fromNullishOr(spec.mouthShapes),
    Option.flatMap(Rec.get(vowel)),
    Option.getOrElse((): VowelShape => ({})),
  );
  const base = SHAPES[vowel];
  return pipe(
    base,
    Rec.map((value, key) => given[key] ?? value),
  );
};

const voiceVolume = (input: VowelInput): number =>
  Option.getOrElse(
    input.loud,
    () => Math.max(input.volume, ZERO) ** VOICE.power * Num.lerp(VOICE.breathy, ONE, input.voiced),
  );

const openVolume = (input: VowelInput): number =>
  Option.getOrElse(
    input.loud,
    () => input.volume ** VOICE.power * VOICE.openGain * Num.lerp(VOICE.breathy, ONE, input.voiced),
  );

const talkOf = (input: VowelInput): number =>
  Option.match(input.loud, {
    onNone: () => Num.sstep(VOICE.talkFrom, VOICE.talkTo, input.volume),
    onSome: () => ONE,
  });

export const voiceOf = (input: VowelInput): Voice => ({
  weights: input.weights,
  volume: voiceVolume(input),
});

export class VowelMouth {
  readonly #shapes: Readonly<Record<Vowel, Shape>>;
  readonly #rest: Readonly<Params>;

  public constructor(spec: AvatarSpec, rest: Readonly<Params>) {
    this.#shapes = vowelRecord((vowel) => shapeOf(spec, vowel));
    this.#rest = rest;
  }

  public get resting(): MouthTargets {
    return pipe(
      SHAPE_TARGETS,
      Rec.map((param, key) => Number(key !== "open") * this.#rest[param]),
    );
  }

  public readonly targetsOf = (input: VowelInput): MouthTargets => {
    let sum = ZERO;
    const totals = new Map<ShapeKey, number>();
    for (const vowel of VOWELS) {
      const weight = input.weights[vowel];
      sum += weight;
      for (const key of Rec.keys(SHAPE_TARGETS)) {
        totals.set(key, (totals.get(key) ?? ZERO) + weight * this.#shapes[vowel][key]);
      }
    }
    const talk = talkOf(input);
    const silent = sum < VOICE.quiet;
    return pipe(
      SHAPE_TARGETS,
      Rec.map((param, key) => {
        const value = this.#averageOf(key, { totals, sum, silent });
        if (key === "open") {
          return Num.clamp(value * openVolume(input), ZERO, ONE);
        }
        return Num.lerp(this.#rest[param], value, talk);
      }),
    );
  };

  readonly #averageOf = (
    key: ShapeKey,
    at: {
      readonly totals: ReadonlyMap<ShapeKey, number>;
      readonly sum: number;
      readonly silent: boolean;
    },
  ): number => {
    if (!at.silent) {
      return (at.totals.get(key) ?? ZERO) / at.sum;
    }
    if (key === "open") {
      return VOICE.restOpen;
    }
    return this.#rest[SHAPE_TARGETS[key]];
  };
}

/** @hime5 utsushimi.vowels.silent */
export const SILENT: VowelWeights = vowelRecord(() => ZERO);
