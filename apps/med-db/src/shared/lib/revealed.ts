import { Array, pipe } from "effect";

/** @hime5 med-db.revealed.reveal-step */
export const REVEAL_STEP = 100;

export const revealMore = (count: number): number => count + REVEAL_STEP;

export const revealed = <Row>(
  rows: readonly Row[],
  count: number,
): Readonly<{ shown: readonly Row[]; hasMore: boolean }> => ({
  shown: pipe(rows, Array.take(count)),
  hasMore: count < rows.length,
});
