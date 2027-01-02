import { describe, expect, it } from "vite-plus/test";

import { seedOfDay } from "./horde-seed.ts";

/** @hime5 monkey-test.horde-seed.test.day-start */
const DAY_START = Date.parse("2026-11-28T00:00:00Z");

/** @hime5 monkey-test.horde-seed.test.day-end */
const DAY_END = Date.parse("2026-11-28T23:59:59.999Z");

/** @hime5 monkey-test.horde-seed.test.day-after */
const DAY_AFTER = Date.parse("2026-11-29T00:00:00Z");

describe("seedOfDay", () => {
  it("gives every moment of one UTC day the same seed", () => {
    expect(seedOfDay(DAY_START)).toBe(seedOfDay(DAY_END));
    expect(seedOfDay(DAY_AFTER)).not.toBe(seedOfDay(DAY_END));
  });
});
