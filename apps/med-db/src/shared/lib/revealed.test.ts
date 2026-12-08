import { Array } from "effect";
import { identity } from "effect/Function";
import { describe, expect, it } from "vite-plus/test";

import { REVEAL_STEP, revealed, revealMore } from "./revealed.ts";

/** @hime5 med-db.revealed.test.total */
const TOTAL = 250;

/** @hime5 med-db.revealed.test.rows */
const ROWS = Array.makeBy(TOTAL, identity);

describe("revealed", () => {
  it("描く数までの行だけを返す", () => {
    expect(revealed(ROWS, REVEAL_STEP).shown).toHaveLength(REVEAL_STEP);
  });

  it("残りがあるかを返す", () => {
    expect(revealed(ROWS, REVEAL_STEP).hasMore).toBe(true);
    expect(revealed(ROWS, TOTAL).hasMore).toBe(false);
  });

  it("足すたびに一区切り増やす", () => {
    expect(revealed(ROWS, revealMore(REVEAL_STEP)).shown).toHaveLength(REVEAL_STEP + REVEAL_STEP);
  });
});
