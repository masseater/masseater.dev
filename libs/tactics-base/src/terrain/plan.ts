import { Array as Arr, pipe } from "effect";

import { cellKey, ORIGIN, pathBetween, ringOf } from "#/hex.ts";
import type { Cell } from "#/hex.ts";

import { GROUND } from "./tile.ts";
import type { TileKind } from "./tile.ts";

/** @hime5 tactics-base.plan.claim */
export type Claim = Readonly<{ cell: Cell; raised: boolean; apron: boolean }>;

/** @hime5 tactics-base.plan.layout */
export type Layout = Readonly<{
  pads: readonly Cell[];
  spares: readonly Cell[];
  claims: readonly Claim[];
}>;

/** @hime5 tactics-base.plan.plan */
export type Plan = Readonly<{
  kinds: ReadonlyMap<string, TileKind>;
  levels: ReadonlyMap<string, number>;
}>;

/** @hime5 tactics-base.plan.mound */
const MOUND = { top: 3, slope: 2 } as const;

/** @hime5 tactics-base.plan.paved */
type Paved = readonly [string, TileKind];
/** @hime5 tactics-base.plan.graded */
type Graded = readonly [string, number];

const paved =
  (kind: TileKind) =>
  (cell: Cell): Paved => [cellKey(cell), kind];

const graded =
  (level: number) =>
  (cell: Cell): Graded => [cellKey(cell), level];

const footprint = ({ cell }: Claim): readonly Cell[] => [cell, ...ringOf(cell)];

const approach = ({ cell }: Claim): readonly Cell[] => pathBetween(ORIGIN, cell);

const skirt = (claim: Claim): readonly Cell[] => {
  if (claim.apron) {
    return pipe(ringOf(claim.cell), Arr.flatMap(ringOf));
  }
  return [];
};

const mound = (claim: Claim): readonly Graded[] => {
  if (claim.raised) {
    return [
      graded(MOUND.top)(claim.cell),
      ...pipe(ringOf(claim.cell), Arr.map(graded(MOUND.slope))),
    ];
  }
  return pipe(footprint(claim), Arr.map(graded(GROUND)));
};

const kindsOf = ({ pads, spares, claims }: Layout): readonly Paved[] => [
  ...pipe(spares, Arr.map(paved("concrete"))),
  ...pipe(claims, Arr.flatMap(approach), Arr.map(paved("concrete"))),
  ...pipe(claims, Arr.flatMap(footprint), Arr.map(paved("concrete"))),
  ...pipe(ringOf(ORIGIN), Arr.map(paved("concrete"))),
  paved("pad")(ORIGIN),
  ...pipe(pads, Arr.map(paved("pad"))),
];

const levelsOf = ({ claims }: Layout): readonly Graded[] => [
  ...pipe(claims, Arr.flatMap(skirt), Arr.map(graded(GROUND))),
  ...pipe(claims, Arr.flatMap(mound)),
  ...pipe([ORIGIN, ...ringOf(ORIGIN)], Arr.map(graded(GROUND))),
];

export const planOf = (layout: Layout): Plan => ({
  kinds: new Map(kindsOf(layout)),
  levels: new Map(levelsOf(layout)),
});
