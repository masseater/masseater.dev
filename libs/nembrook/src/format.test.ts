import { describe, expect, it } from "vite-plus/test";

import { clock, jst, percent, signed } from "./format.ts";

/** @hime5 nembrook.format.test.seconds */
const SECONDS = { short: 5, long: 125.9 } as const;

/** @hime5 nembrook.format.test.shift */
const SHIFT = { up: 3, down: -2, none: 0 } as const;

/** @hime5 nembrook.format.test.share */
const SHARE = 0.756;

describe("format", () => {
  it("writes seconds as minutes and seconds", () => {
    expect(clock(SECONDS.short)).toBe("0:05");
    expect(clock(SECONDS.long)).toBe("2:05");
  });

  it("writes a shift with its sign", () => {
    expect(signed(SHIFT.up)).toBe("+3");
    expect(signed(SHIFT.down)).toBe("−2");
    expect(signed(SHIFT.none)).toBe("0");
  });

  it("writes a share as a whole percentage", () => {
    expect(percent(SHARE)).toBe("76%");
  });

  it("writes an instant in Japan time and keeps text that is not an instant", () => {
    expect(jst("2026-11-29T03:25:00Z")).toBe("11/29 12:25");
    expect(jst("soon")).toBe("soon");
  });
});
