import { Array as Arr, pipe } from "effect";

import type { MODEL_NAMES } from "#/shared/config/index.ts";
import { VOWELS } from "#/shared/lib/vowels.ts";

export type ModelName = (typeof MODEL_NAMES)[number];

export interface Pose {
  readonly id: string;
  readonly query: string;
}

const LAST_DIRECTION = 8;
const STATIC_SECONDS = 2;
const FIRST_INDEX = 0;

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

const DEMO_MIDDLE = 7.5;
const DEMO_LATE = 13;

export const DEMO_SECONDS = [STATIC_SECONDS, DEMO_MIDDLE, DEMO_LATE] as const;

const staticPose = (id: string, query: string): Pose => ({
  id,
  query: `${query}&sim=${STATIC_SECONDS}`,
});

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

const COMMON = "ui=0&bg=transparent";

export interface Target {
  readonly model: ModelName;
  readonly pose: Pose;
}

export const upstreamUrl = ({ model, pose }: Target): string =>
  `/upstream/index.html?model=${model}&${COMMON}&${pose.query}`;

export const portUrl = ({ model, pose }: Target): string =>
  `/src/features/compare-upstream/ui/port.test.html?model=${model}&${COMMON}&assets=/upstream/&${pose.query}`;
