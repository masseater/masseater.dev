import { Array as Arr, pipe } from "effect";

import type { MODEL_NAMES } from "#/config/index.ts";
import { VOWELS } from "#/vowels.ts";

export type ModelName = (typeof MODEL_NAMES)[number];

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

/** @hime5 utsushimi.poses.test.support.expressions */
export const EXPRESSIONS = [
  "通常",
  "にこ",
  "笑顔",
  "わーい",
  "にしし",
  "にやり",
  "ウインク",
  "閉じ目",
  "びっくり",
  "ぽかん",
  "ジト目",
  "怒り",
  "困り",
  "ω",
  "照れ",
  "蔑む",
  "青ざめ",
  "ハート",
  "キラキラ",
  "ぐるぐる",
  "闇",
  "てへ",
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

export interface Target {
  readonly model: ModelName;
  readonly pose: Pose;
}

export const upstreamUrl = ({ model, pose }: Target): string =>
  `/upstream/index.html?model=${model}&${COMMON}&${pose.query}`;

export const portUrl = ({ model, pose }: Target): string =>
  `/src/compare-upstream/port.test.html?model=${model}&${COMMON}&assets=/upstream/&${pose.query}`;
