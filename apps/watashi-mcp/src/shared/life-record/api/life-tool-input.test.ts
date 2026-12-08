import { Schema, String as Str } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { LifeTrendInput } from "./life-tool-input.ts";

const readable = Schema.is(LifeTrendInput);

/** @hime5 watashi-mcp.life-tool-input.test.fits */
const FITS = 64;

/** @hime5 watashi-mcp.life-tool-input.test.too-long */
const TOO_LONG = 65;

const trendOf = (times: number): unknown => ({
  metric: Str.repeat(times)("a"),
  from: "2026-11-01",
  to: "2026-11-08",
});

describe("life_trend の入力", () => {
  it("名前として長すぎる metric を断る", () => {
    expect(readable(trendOf(FITS))).toBe(true);
    expect(readable(trendOf(TOO_LONG))).toBe(false);
  });
});
