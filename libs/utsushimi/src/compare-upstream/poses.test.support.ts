import { Array as Arr, pipe } from "effect";

import type { MODEL_NAMES } from "#/config/index.ts";
import { EXPRESSION } from "#/control-panel/index.ts";
import { VOWELS } from "#/vowels.ts";

export type ModelName = (typeof MODEL_NAMES)[number];

/** @hime5 utsushimi.poses.test.support.pose */
export interface Pose {
  readonly id: string;
  readonly query: string;
}

/** @hime5 utsushimi.poses.test.support.last-direction */
const LAST_DIRECTION = 8;

/** @hime5 utsushimi.poses.test.support.static-seconds */
const STATIC_SECONDS = 2;

/** @hime5 utsushimi.poses.test.support.first-index */
const FIRST_INDEX = 0;

export const EXPRESSIONS = [
  EXPRESSION.normal,
  EXPRESSION.smile,
  EXPRESSION.laugh,
  EXPRESSION.yay,
  EXPRESSION.grin,
  EXPRESSION.smirk,
  EXPRESSION.wink,
  EXPRESSION.closedEyes,
  EXPRESSION.surprised,
  EXPRESSION.blank,
  EXPRESSION.stare,
  EXPRESSION.angry,
  EXPRESSION.troubled,
  EXPRESSION.catMouth,
  EXPRESSION.shy,
  EXPRESSION.scorn,
  EXPRESSION.pale,
  EXPRESSION.heart,
  EXPRESSION.sparkle,
  EXPRESSION.dizzy,
  EXPRESSION.dark,
  EXPRESSION.tehe,
] as const;

/** @hime5 utsushimi.poses.test.support.demo-middle */
const DEMO_MIDDLE = 7.5;

/** @hime5 utsushimi.poses.test.support.demo-late */
const DEMO_LATE = 13;

/** @hime5 utsushimi.poses.test.support.demo-seconds */
export const DEMO_SECONDS = [STATIC_SECONDS, DEMO_MIDDLE, DEMO_LATE] as const;

const staticPose = (id: string, query: string): Pose => ({
  id,
  query: `${query}&sim=${STATIC_SECONDS}`,
});

/** @hime5 utsushimi.poses.test.support.poses */
export const POSES: readonly Pose[] = [
  ...pipe(
    Arr.range(FIRST_INDEX, LAST_DIRECTION),
    Arr.map((direction) => staticPose(`dir-${direction}`, `dir=${direction}`)),
  ),
  ...pipe(
    EXPRESSIONS,
    Arr.map((name) => staticPose(`exp-${name}`, `exp=${encodeURIComponent(name)}`)),
  ),
  ...pipe(
    VOWELS,
    Arr.map((vowel) => staticPose(`vowel-${vowel}`, `vowel=${vowel}`)),
  ),
  staticPose("hair-off", "hair=0"),
  ...pipe(
    DEMO_SECONDS,
    Arr.map((seconds) => ({ id: `demo-${seconds}`, query: `mode=demo&sim=${seconds}` })),
  ),
];

/** @hime5 utsushimi.poses.test.support.common */
const COMMON = "ui=0&bg=transparent";

/** @hime5 utsushimi.poses.test.support.target */
export interface Target {
  readonly model: ModelName;
  readonly pose: Pose;
}

export const upstreamUrl = ({ model, pose }: Target): string =>
  `/upstream/index.html?model=${model}&${COMMON}&${pose.query}`;

export const portUrl = ({ model, pose }: Target): string =>
  `/src/compare-upstream/port.test.html?model=${model}&${COMMON}&assets=/upstream/&${pose.query}`;
