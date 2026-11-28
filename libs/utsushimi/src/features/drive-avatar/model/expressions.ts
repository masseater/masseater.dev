import type { AvatarSpec, ExpressionSpec } from "#/entities/rig/index.ts";

import KEYED from "./expressions.json" with { type: "json" };

export const NEUTRAL = "通常";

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

export type ExpressionTable = Readonly<Record<string, ExpressionSpec>>;

const BUILT_IN: ExpressionTable = KEYED;

export const expressionsOf = (spec: AvatarSpec): ExpressionTable => ({
  ...BUILT_IN,
  ...spec.expr,
});
