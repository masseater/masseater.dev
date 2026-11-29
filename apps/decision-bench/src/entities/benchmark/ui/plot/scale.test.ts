import { Array as Arr } from "effect";
import { expect, test } from "vite-plus/test";

import { across, down, ticksOf } from "./scale.ts";

const HALF = 50;
const FULL = 100;
const THREE_QUARTERS = 75;
const ZERO = 0;
const EIGHTY = 80;
const TWENTY = 20;
const ROUND_TICKS = Arr.map(Arr.range(ZERO, FULL / TWENTY), (step) => step * TWENTY);

test("a value maps to its share of the domain, measured from the left and from the top", () => {
  expect(across([HALF, FULL])(THREE_QUARTERS)).toBe(HALF);
  expect(down([ZERO, FULL])(EIGHTY)).toBe(TWENTY);
});

test("ticks are round numbers that cover the domain", () => {
  expect(ticksOf([ZERO, FULL])).toStrictEqual(ROUND_TICKS);
});
