import { String as Str } from "effect";

const START = 0;

const DAY_LENGTH = 10;

export const dayOf: (stamp: string) => string = Str.slice(START, DAY_LENGTH);
