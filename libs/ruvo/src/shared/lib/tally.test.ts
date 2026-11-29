import { describe, expect, it } from "vite-plus/test";

import { count, ratio, reach, rounded, runs, sum } from "./tally.ts";

const FLAGS = [true, true, false, true, false, false, true];
const LENGTH = FLAGS.length;
const EXPECTED = { total: 21, hits: 4, runs: 3, reach: 2 } as const;
const PART = { part: 1, whole: 4, quarter: 0.25, none: 0 } as const;
const THIRD = { value: 0.3333, digits: 2, rounded: 0.33 } as const;

const flag = (index: number): boolean => FLAGS[index] ?? false;

describe("tallies over a range", () => {
  it("sums, counts and counts runs", () => {
    expect(sum(LENGTH)((index) => index)).toBe(EXPECTED.total);
    expect(count(LENGTH)(flag)).toBe(EXPECTED.hits);
    expect(runs(LENGTH)(flag)).toBe(EXPECTED.runs);
  });

  it("stops reaching at the first miss", () => {
    expect(reach(LENGTH)(flag)).toBe(EXPECTED.reach);
  });

  it("gives zero for a ratio of nothing", () => {
    expect(ratio({ part: PART.part, whole: PART.whole })).toBe(PART.quarter);
    expect(ratio({ part: PART.part, whole: PART.none })).toBe(PART.none);
    expect(rounded(THIRD.digits)(THIRD.value)).toBe(THIRD.rounded);
  });
});
