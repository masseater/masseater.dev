import { Number as Numeric, Array as Arr } from "effect";

import { ONE, ZERO } from "#/consts.ts";

import type { AvatarSpec } from "./spec.ts";
import type { Tune } from "./tables.ts";

/** @hime5 utsushimi.head.pose */
export interface Pose {
  sinY: number;
  cosY: number;
  sinP: number;
  cosP: number;
  sinR: number;
  cosR: number;
  offsetX: number;
  offsetY: number;
  down: number;
  tilt: number;
}

/** @hime5 utsushimi.head.body-state */
export interface BodyState {
  breath: number;
  sway: number;
  roll: number;
  act: number;
  shoulder: number;
}

/** @hime5 utsushimi.rig.head.head */
export interface Head {
  readonly centerX: number;
  readonly pivotY: number;
  readonly faceTop: number;
  readonly faceHeight: number;
  readonly faceRadius: number;
  readonly faceRows: readonly number[];
  readonly tiltOrigin: number;
  readonly bodyBottom: number;
  readonly pose: Readonly<Pose>;
  readonly body: Readonly<BodyState>;
  readonly tune: Tune;
}

/** @hime5 utsushimi.head.head */
export const HEAD = {
  pivotY: 820,
  rollX: 1500,
  rollY: 1140,
  bodyX: 1500,
} as const;

export const restPose = (): Pose => ({
  sinY: ZERO,
  cosY: ONE,
  sinP: ZERO,
  cosP: ONE,
  sinR: ZERO,
  cosR: ONE,
  offsetX: ZERO,
  offsetY: ZERO,
  down: ZERO,
  tilt: ZERO,
});

export const restBody = (): BodyState => ({
  breath: ZERO,
  sway: ZERO,
  roll: ZERO,
  act: ZERO,
  shoulder: ZERO,
});

export const makeHead = (parts: {
  readonly spec: AvatarSpec;
  readonly tune: Tune;
  readonly pose: Readonly<Pose>;
  readonly body: Readonly<BodyState>;
}): Head => {
  const { face } = parts.spec.curves;
  return {
    centerX: face.cx,
    pivotY: HEAD.pivotY,
    faceTop: face.y0,
    faceHeight: face.radius.length,
    faceRadius: Arr.match(face.radius, {
      onEmpty: () => Number.NEGATIVE_INFINITY,
      onNonEmpty: Arr.max(Numeric.Order),
    }),
    faceRows: face.radius,
    tiltOrigin: face.y0 + face.radius.length - ONE,
    bodyBottom: parts.spec.yMax,
    pose: parts.pose,
    body: parts.body,
    tune: parts.tune,
  };
};
