import type { AvatarSpec, ExpressionSpec } from "#/rig/index.ts";

import KEYED from "./expressions.json" with { type: "json" };

/** @hime5 utsushimi.expressions.neutral */
export const NEUTRAL = "通常";

/** @hime5 utsushimi.expressions.ex-keys */
export const EX_KEYS = [
  "eyeSmile",
  "eyeNarrow",
  "browY",
  "browAngle",
  "browShow",
  "mouthOpen",
  "mouthForm",
  "mouthWave",
  "mouthTongue",
  "eyeTilt",
  "eyeJito",
  "eyeShut",
  "irisSize",
  "cheek",
  "browForm",
] as const;

export type ExKey = (typeof EX_KEYS)[number];

/** @hime5 utsushimi.expressions.expression-table */
export type ExpressionTable = Readonly<Record<string, ExpressionSpec>>;

/** @hime5 utsushimi.expressions.built-in */
const BUILT_IN: ExpressionTable = KEYED;

export const expressionsOf = (spec: AvatarSpec): ExpressionTable => ({
  ...BUILT_IN,
  ...spec.expr,
});
