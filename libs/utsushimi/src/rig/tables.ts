import { Option, Record as Rec, pipe } from "effect";

import { Num } from "#/num.ts";

/** @hime5 utsushimi.tables.bounds */
export interface Bounds {
  readonly min: number;
  readonly max: number;
}

/** @hime5 utsushimi.tables.range */
export interface Range extends Bounds {
  readonly def: number;
}

/** @hime5 utsushimi.tables.param-range */
export interface ParamRange extends Range {
  readonly rate: number;
}

/** @hime5 utsushimi.tables.param-table */
export const PARAM_TABLE = {
  yaw: { min: -30, max: 30, def: 0, rate: 9 },
  pitch: { min: -25, max: 25, def: 0, rate: 9 },
  roll: { min: -45, max: 45, def: 0, rate: 9 },
  bodyX: { min: -1, max: 1, def: 0, rate: 5 },
  eyeR: { min: 0, max: 1.2, def: 1, rate: 45 },
  eyeL: { min: 0, max: 1.2, def: 1, rate: 45 },
  eyeSmile: { min: 0, max: 1, def: 0, rate: 18 },
  gazeX: { min: -1, max: 1, def: 0, rate: 24 },
  gazeY: { min: -1, max: 1, def: 0, rate: 24 },
  browY: { min: -1, max: 1, def: 0, rate: 16 },
  browAngle: { min: -1, max: 1, def: 0, rate: 16 },
  browShow: { min: 0, max: 1, def: 0, rate: 12 },
  eyeTilt: { min: -1, max: 1, def: 0, rate: 18 },
  eyeJito: { min: 0, max: 1, def: 0, rate: 18 },
  eyeShut: { min: 0, max: 1, def: 0, rate: 18 },
  irisSize: { min: -1, max: 1, def: 0, rate: 18 },
  cheek: { min: 0, max: 1, def: 0, rate: 10 },
  browForm: { min: -1, max: 1, def: 0, rate: 16 },
  mouthOpen: { min: 0, max: 1, def: 0, rate: 32 },
  mouthForm: { min: -1, max: 1, def: 0, rate: 16 },
  mouthWidth: { min: 0.4, max: 1.3, def: 1, rate: 20 },
  mouthRound: { min: 0, max: 1, def: 0, rate: 22 },
  mouthTeeth: { min: 0, max: 1, def: 0, rate: 22 },
  mouthWave: { min: 0, max: 1, def: 0, rate: 14 },
  mouthFang: { min: 0, max: 1, def: 0, rate: 14 },
  mouthTongue: { min: 0, max: 1, def: 0, rate: 14 },
  mouthY: { min: -1, max: 1, def: 0, rate: 22 },
  mouthTop: { min: -1, max: 1, def: 0, rate: 22 },
  mouthPoint: { min: 0, max: 1, def: 0, rate: 22 },
  mouthLift: { min: 0, max: 1, def: 0.15, rate: 22 },
} as const satisfies Readonly<Record<string, ParamRange>>;

export type ParamKey = keyof typeof PARAM_TABLE;

/** @hime5 utsushimi.tables.params */
export type Params = Record<ParamKey, number>;

/** @hime5 utsushimi.tables.tune-table */
export const TUNE_TABLE = {
  yawMax: { min: 5, max: 33, def: 20 },
  upMax: { min: 0, max: 16, def: 5 },
  downMax: { min: 0, max: 31, def: 5 },
  rollMax: { min: 0, max: 25, def: 18 },
  depth: { min: 0.5, max: 1.3, def: 1 },
  sway: { min: 0, max: 2.5, def: 1.5 },
  solid: { min: 0, max: 2, def: 1 },
  faceFit: { min: 0, max: 1, def: 0 },
  mouthFit: { min: 0, max: 1, def: 0 },
  mouthDownSize: { min: 0, max: 3, def: 0 },
  mouthPitchBend: { min: 0, max: 2, def: 0 },
  eyeFit: { min: 0, max: 1.3, def: 0 },
  headTilt: { min: 0, max: 1.6, def: 0 },
  faceDown: { min: 0, max: 1.5, def: 0 },
  turn: { min: 0, max: 2, def: 1 },
  strand: { min: 0, max: 2, def: 1 },
  fluff: { min: 0, max: 2.5, def: 1 },
  exprLive: { min: 0, max: 2, def: 1 },
  link: { min: 0, max: 2, def: 1 },
  browBounce: { min: 0, max: 2, def: 0 },
  bodyMove: { min: 0, max: 2, def: 1 },
  lash: { min: 0, max: 1.5, def: 0 },
} as const satisfies Readonly<Record<string, Range>>;

export type Tune = Readonly<Record<keyof typeof TUNE_TABLE, number>>;

/** @hime5 utsushimi.tables.eye-tune-table */
export const EYE_TUNE_TABLE = {
  puru: { min: 0, max: 2, def: 1 },
  lens: { min: 0, max: 2, def: 1 },
  shimmer: { min: 0, max: 2, def: 1 },
  gazeBounce: { min: 0, max: 2, def: 1 },
} as const satisfies Readonly<Record<string, Range>>;

export type EyeTune = Readonly<Record<keyof typeof EYE_TUNE_TABLE, number>>;

/** @hime5 utsushimi.tables.user-table */
export const USER_TABLE = {
  sway: { min: 0, max: 1.5, def: 1 },
  body: { min: 0, max: 1.5, def: 1 },
  puru: { min: 0, max: 1.5, def: 1 },
} as const satisfies Readonly<Record<string, Range>>;

export type UserTaste = Readonly<Record<keyof typeof USER_TABLE, number>>;

/** @hime5 utsushimi.tables.phys-table */
export const PHYS_TABLE = {
  gain: { min: 0, max: 3 },
  stiffness: { min: 15, max: 300 },
  damping: { min: 0.5, max: 25 },
  taste: { min: 0, max: 2 },
} as const satisfies Readonly<Record<string, Bounds>>;

/** @hime5 utsushimi.tables.shape-table */
export const SHAPE_TABLE = {
  open: { min: 0.4, max: 1.6 },
  width: { min: 0.6, max: 1.4 },
  offset: { min: -1, max: 1 },
} as const satisfies Readonly<Record<string, Bounds>>;

export type ShapeKnob = keyof typeof SHAPE_TABLE;

/** @hime5 utsushimi.tables.overrides */
export type Overrides = Readonly<Record<string, number>>;

const valueOf =
  (overrides: Overrides) =>
  (range: Range, key: string): number =>
    pipe(
      Rec.get(overrides, key),
      Option.match({
        onNone: () => range.def,
        onSome: (value) => Num.clamp(value, range.min, range.max),
      }),
    );

const resolve = <Key extends string>(
  table: Readonly<Record<Key, Range>>,
  overrides: Overrides,
): Record<Key, number> => pipe(table, Rec.map(valueOf(overrides)));

/** @hime5 utsushimi.tables.tables */
export const Tables = { resolve };
