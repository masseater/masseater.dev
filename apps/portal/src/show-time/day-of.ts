import { String as Str } from "effect";

/** @hime5 portal.day-of.start */
const START = 0;

/** @hime5 portal.day-of.day-length */
const DAY_LENGTH = 10;

export const dayOf: (stamp: string) => string = Str.slice(START, DAY_LENGTH);
