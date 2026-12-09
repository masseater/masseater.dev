import { ONE, ZERO } from "#/consts.ts";

/** @hime5 utsushimi.selectors.selector */
export type Selector = readonly [number, number, number, number];

/** @hime5 utsushimi.selectors.face */
export const FACE: Selector = [ONE, ZERO, ZERO, ZERO];

/** @hime5 utsushimi.selectors.eye-r */
export const EYE_R: Selector = [ZERO, ONE, ZERO, ZERO];

/** @hime5 utsushimi.selectors.eye-l */
export const EYE_L: Selector = [ZERO, ZERO, ONE, ZERO];

/** @hime5 utsushimi.selectors.none */
export const NONE: Selector = [ZERO, ZERO, ZERO, ZERO];
