import { Array as Arr, Record as Rec, pipe, Number as Num } from "effect";

import { SPECS, TICK } from "./spec.ts";
import type { Burst, Source } from "./spec.ts";

/** @hime5 tactics-base.trail.none */
const NONE = 0;

/** @hime5 tactics-base.trail.longest */
const LONGEST = pipe(
  Rec.values(SPECS),
  Arr.map(({ life }) => life),
  Arr.match({ onEmpty: () => Number.NEGATIVE_INFINITY, onNonEmpty: Arr.max(Num.Order) }),
);

const alive = ({ kind, age }: Burst): boolean => age >= NONE && age < SPECS[kind].life;

const burstsAt =
  (time: number, sourcesAt: (moment: number) => readonly Source[]) =>
  (tick: number): readonly Burst[] =>
    pipe(
      sourcesAt(tick * TICK),
      Arr.map((source) => ({ ...source, age: time - tick * TICK, salt: tick })),
    );

export const trailOf = (
  time: number,
  sourcesAt: (moment: number) => readonly Source[],
): readonly Burst[] => {
  const last = Math.floor(time / TICK);
  const first = Math.max(NONE, Math.ceil((time - LONGEST) / TICK));
  return pipe(Arr.range(first, last), Arr.flatMap(burstsAt(time, sourcesAt)), Arr.filter(alive));
};
