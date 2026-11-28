import { ONE, ZERO } from "#/shared/lib/consts.ts";

export type Selector = readonly [number, number, number, number];

export const FACE: Selector = [ONE, ZERO, ZERO, ZERO];
export const EYE_R: Selector = [ZERO, ONE, ZERO, ZERO];
export const EYE_L: Selector = [ZERO, ZERO, ONE, ZERO];
export const NONE: Selector = [ZERO, ZERO, ZERO, ZERO];
