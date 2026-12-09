import { Array as Arr, Option, Order, pipe } from "effect";
import type { Vector3 } from "three";

import { hash } from "#/hash.ts";
import { spotOf } from "#/hex.ts";
import type { Cell } from "#/hex.ts";
import type { Assignment } from "#/roam-base/index.ts";
import type { Layout } from "#/terrain/index.ts";

/** @hime5 tactics-base.roster.posting */
export type Posting = Readonly<{
  index: number;
  errand: Assignment;
  spare: Option.Option<Vector3>;
}>;

/** @hime5 tactics-base.roster.lead */
export const LEAD = 0;

/** @hime5 tactics-base.roster.sorties */
const SORTIES = { share: 0.2, salt: 29 } as const;

/** @hime5 tactics-base.roster.first-pad */
const FIRST_PAD = 1;

const apart = (left: Cell, right: Cell): number => spotOf(left).distanceTo(spotOf(right));

const claimSpares = ({ pads, spares }: Layout): ReadonlyMap<number, Cell> =>
  Arr.reduce(spares, new Map<number, Cell>(), (claimed, spare) =>
    pipe(
      pads,
      Arr.map((pad, at) => ({ at: at + FIRST_PAD, gap: apart(pad, spare) })),
      Arr.filter(({ at }) => !claimed.has(at)),
      Arr.sortWith(({ gap }) => gap, Order.Number),
      Arr.head,
      Option.match({
        onNone: () => claimed,
        onSome: ({ at }) => new Map([...claimed, [at, spare]]),
      }),
    ),
  );

const assignmentOf = (index: number, spare: Option.Option<Vector3>): Assignment => {
  if (index !== LEAD && Option.isSome(spare)) {
    return { duty: "hop", salt: index };
  }
  if (index !== LEAD && hash(index, SORTIES.salt) < SORTIES.share) {
    return { duty: "sortie", salt: index };
  }
  return { duty: "stay", salt: index };
};

export const rosterOf = (
  layout: Layout,
  topOf: (cell: Cell) => Option.Option<Vector3>,
): ((index: number) => Posting) => {
  const claimed = claimSpares(layout);
  return (index) => {
    const spare = pipe(Option.fromNullishOr(claimed.get(index)), Option.flatMap(topOf));
    return { index, spare, errand: assignmentOf(index, spare) };
  };
};
