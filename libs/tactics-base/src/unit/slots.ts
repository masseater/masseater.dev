import { Array as Arr, Order, pipe } from "effect";

import { cellKey, spotOf } from "#/hex.ts";
import type { Cell } from "#/hex.ts";

/** @hime5 tactics-base.slots.authored */
const AUTHORED: readonly Cell[] = [
  { column: 0, row: 2 },
  { column: 2, row: 3 },
  { column: -2, row: 2 },
  { column: 0, row: 4 },
  { column: 4, row: 4 },
  { column: 2, row: 5 },
  { column: -2, row: 4 },
  { column: 0, row: 6 },
  { column: 6, row: 4 },
  { column: -4, row: 2 },
  { column: -2, row: 6 },
  { column: 4, row: 2 },
  { column: 6, row: 2 },
  { column: -4, row: 4 },
  { column: -4, row: -2 },
  { column: 0, row: -2 },
  { column: -4, row: 0 },
  { column: 4, row: -2 },
  { column: 3, row: -1 },
  { column: 0, row: -4 },
  { column: 2, row: -3 },
  { column: -2, row: -1 },
  { column: 2, row: 1 },
];

/** @hime5 tactics-base.slots.spares */
export const SPARES: readonly Cell[] = [
  { column: 4, row: 1 },
  { column: 3, row: 5 },
  { column: 5, row: -2 },
  { column: -5, row: 2 },
];

/** @hime5 tactics-base.slots.field */
const FIELD = { reach: 8, pitch: 2, clear: 12, even: 0 } as const;

const reachOf = (cell: Cell): number => {
  const spot = spotOf(cell);
  return Math.hypot(spot.x, spot.z);
};

/** @hime5 tactics-base.slots.lattice */
const lattice = pipe(
  Arr.range(-FIELD.reach, FIELD.reach),
  Arr.flatMap((column) =>
    pipe(
      Arr.range(-FIELD.reach, FIELD.reach),
      Arr.map((row) => ({ column, row })),
    ),
  ),
  Arr.filter(
    ({ column, row }) => column % FIELD.pitch === FIELD.even && row % FIELD.pitch === FIELD.even,
  ),
  Arr.filter((cell) => reachOf(cell) <= FIELD.clear),
  Arr.sortWith(reachOf, Order.Number),
);

export const slotsFor = (count: number, taken: ReadonlySet<string>): readonly Cell[] => {
  const used = new Set([...taken, ...pipe(AUTHORED, Arr.map(cellKey))]);
  const spare = pipe(
    lattice,
    Arr.filter((cell) => !used.has(cellKey(cell))),
  );
  return pipe([...AUTHORED, ...spare], Arr.take(count));
};
