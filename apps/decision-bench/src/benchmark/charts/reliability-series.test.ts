import { Array as Arr, Option } from "effect";
import { expect, test } from "vite-plus/test";

import { confidenceDomain, confidenceTicks, emphasisOf } from "./reliability-series.ts";

/** @hime5 decision-bench.reliability-series.test.point */
const POINT = { key: "a#0", accuracy: 50, count: 3 };

/** @hime5 decision-bench.reliability-series.test.lowest-confidence */
const LOWEST_CONFIDENCE = 67;

/** @hime5 decision-bench.reliability-series.test.axis-start */
const AXIS_START = 60;

/** @hime5 decision-bench.reliability-series.test.axis-end */
const AXIS_END = 100;

/** @hime5 decision-bench.reliability-series.test.ten */
const TEN = 10;

/** @hime5 decision-bench.reliability-series.test.tens */
const TENS = Arr.map(Arr.range(AXIS_START / TEN, AXIS_END / TEN), (step) => step * TEN);

test("the confidence axis starts at the lowest confidence rounded down to ten", () => {
  const domain = confidenceDomain([
    {
      model: "a",
      name: "1 a",
      tint: "model-1",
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
