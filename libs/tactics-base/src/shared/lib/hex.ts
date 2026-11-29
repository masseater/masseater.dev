import { Array as Arr, pipe } from "effect";
import { MathUtils, Vector3 } from "three";

export type Cell = Readonly<{ column: number; row: number }>;

const ROOT = 3;
const STEP = { column: 1.5, row: Math.sqrt(ROOT) } as const;
const GROUND = 0;
const HALF = 0.5;
const PAIR = 2;
const ONE = 1;
const NUDGE = { column: 1e-6, row: 2e-6 } as const;
const SIDES = [-ONE, ONE] as const;

export const ORIGIN: Cell = { column: 0, row: 0 };

export const cellKey = ({ column, row }: Cell): string => `${column},${row}`;

const parity = (column: number): number => MathUtils.euclideanModulo(column, PAIR);

export const spotOf = ({ column, row }: Cell): Vector3 =>
  new Vector3(STEP.column * column, GROUND, STEP.row * (row + HALF * parity(column)));

export const cellNear = (spot: Vector3): Cell => {
  const column = Math.round(spot.x / STEP.column);
  return { column, row: Math.round(spot.z / STEP.row - HALF * parity(column)) };
};

export const ringOf = ({ column, row }: Cell): readonly Cell[] => [
  { column, row: row - ONE },
  { column, row: row + ONE },
  ...pipe(
    SIDES,
    Arr.flatMap((side) => [
      { column: column + side, row: row - ONE + parity(column) },
      { column: column + side, row: row + parity(column) },
    ]),
  ),
];

export type Axial = Readonly<{ slant: number; rise: number }>;

export const axialOf = ({ column, row }: Cell): Axial => ({
  slant: column,
  rise: row - (column - parity(column)) / PAIR,
});

export const cellAt = ({ slant, rise }: Axial): Cell => ({
  column: slant,
  row: rise + (slant - parity(slant)) / PAIR,
});

const rounded = ({ slant, rise }: Axial): Axial => {
  const fall = -slant - rise;
  const whole = { slant: Math.round(slant), rise: Math.round(rise), fall: Math.round(fall) };
  const off = {
    slant: Math.abs(whole.slant - slant),
    rise: Math.abs(whole.rise - rise),
    fall: Math.abs(whole.fall - fall),
  };
  if (off.slant > off.fall && off.slant > off.rise) {
    return { slant: -whole.fall - whole.rise, rise: whole.rise };
  }
  if (off.fall > off.rise) {
    return { slant: whole.slant, rise: whole.rise };
  }
  return { slant: whole.slant, rise: -whole.slant - whole.fall };
};

export const stepsBetween = (from: Cell, to: Cell): number => {
  const start = axialOf(from);
  const end = axialOf(to);
  return Math.max(
    Math.abs(start.slant - end.slant),
    Math.abs(start.rise - end.rise),
    Math.abs(start.slant + start.rise - end.slant - end.rise),
  );
};

export const pathBetween = (from: Cell, to: Cell): readonly Cell[] => {
  const start = axialOf(from);
  const end = axialOf(to);
  const steps = stepsBetween(from, to);
  return pipe(
    Arr.range(ONE, Math.max(steps - ONE, ONE)),
    Arr.filter((step) => step < steps),
    Arr.map((step) =>
      cellAt(
        rounded({
          slant: MathUtils.lerp(start.slant, end.slant, step / steps) + NUDGE.column,
          rise: MathUtils.lerp(start.rise, end.rise, step / steps) + NUDGE.row,
        }),
      ),
    ),
  );
};
