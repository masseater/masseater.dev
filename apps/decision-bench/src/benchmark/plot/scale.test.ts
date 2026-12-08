import { Array as Arr } from "effect";
import { expect, test } from "vite-plus/test";

import { across, down, ticksOf } from "./scale.ts";

/** @hime5 decision-bench.scale.test.half */
const HALF = 50;

/** @hime5 decision-bench.scale.test.full */
const FULL = 100;

/** @hime5 decision-bench.scale.test.three-quarters */
const THREE_QUARTERS = 75;

/** @hime5 decision-bench.scale.test.zero */
const ZERO = 0;

/** @hime5 decision-bench.scale.test.eighty */
const EIGHTY = 80;

/** @hime5 decision-bench.scale.test.twenty */
const TWENTY = 20;

/** @hime5 decision-bench.scale.test.round-ticks */
const ROUND_TICKS = Arr.map(Arr.range(ZERO, FULL / TWENTY), (step) => step * TWENTY);

test("a value maps to its share of the domain, measured from the left and from the top", () => {
  expect(across([HALF, FULL])(THREE_QUARTERS)).toBe(HALF);
  expect(down([ZERO, FULL])(EIGHTY)).toBe(TWENTY);
});

test("ticks are round numbers that cover the domain", () => {
  expect(ticksOf([ZERO, FULL])).toStrictEqual(ROUND_TICKS);
});
