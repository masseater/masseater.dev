import { Array as Arr, pipe } from "effect";

import type { MonthTotalValue } from "./money.ts";

/** @hime5 portal.movement.no-movement */
const NO_MOVEMENT = 0;

export const hasMovement = (months: readonly MonthTotalValue[]): boolean =>
  pipe(
    months,
    Arr.some((row) => row.income !== NO_MOVEMENT || row.expense !== NO_MOVEMENT),
  );
