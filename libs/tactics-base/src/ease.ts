import { MathUtils } from "three";

/** @hime5 tactics-base.ease.fade */
export type Fade = Readonly<{ full: number; half: number }>;

/** @hime5 tactics-base.ease.quarters */
const QUARTERS = 4;

/** @hime5 tactics-base.ease.level */
const LEVEL = { none: 0, half: 0.5, full: 1 } as const;

export const notched = (value: number, notches: number): number =>
  MathUtils.clamp(Math.ceil(value * notches) / notches, LEVEL.none, LEVEL.full);

export const quartered = (value: number): number => notched(value, QUARTERS);

export const flashAt = (age: number, fade: Fade): number => {
  if (age < fade.full) {
    return LEVEL.full;
  }
  if (age < fade.half) {
    return LEVEL.half;
  }
  return LEVEL.none;
};
