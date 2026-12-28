import { describe, expect, it } from "vite-plus/test";

import { spansOf } from "./month-spans.ts";

describe("spansOf", () => {
  it("draws income above zero and expense below it", () => {
    expect(spansOf({ month: "2026-11", income: 300, expense: 200, balance: 100 })).toStrictEqual({
      income: { high: 300, low: 0 },
      expense: { high: 0, low: -200 },
    });
  });

  it("puts a negative income below zero and the expense under it", () => {
    expect(spansOf({ month: "2026-12", income: -180, expense: 70, balance: -250 })).toStrictEqual({
      income: { high: 0, low: -180 },
      expense: { high: -180, low: -250 },
    });
  });
});
