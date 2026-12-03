import { Array as Arr, Option } from "effect";
import { expect, test } from "vite-plus/test";

import { confidenceDomain, confidenceTicks, emphasisOf } from "./reliability-series.ts";

const POINT = { key: "a#0", accuracy: 50, count: 3 };
const LOWEST_CONFIDENCE = 67;
const AXIS_START = 60;
const AXIS_END = 100;
const TEN = 10;
const TENS = Arr.map(Arr.range(AXIS_START / TEN, AXIS_END / TEN), (step) => step * TEN);

test("the confidence axis starts at the lowest confidence rounded down to ten", () => {
  const domain = confidenceDomain([
    {
      model: "a",
      name: "1 a",
      color: "red",
      points: [{ ...POINT, confidence: LOWEST_CONFIDENCE }],
    },
  ]);

  expect(domain).toStrictEqual([AXIS_START, AXIS_END]);
  expect(confidenceTicks(domain)).toStrictEqual(TENS);
});

test("focusing one series fades the others", () => {
  expect(emphasisOf({ focus: Option.none(), model: "a" })).toBe("plain");
  expect(emphasisOf({ focus: Option.some("a"), model: "a" })).toBe("focused");
  expect(emphasisOf({ focus: Option.some("b"), model: "a" })).toBe("faded");
});
