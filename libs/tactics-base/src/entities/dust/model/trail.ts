import { Array as Arr, Record as Rec, pipe } from "effect";

import { SPECS, TICK } from "./spec.ts";
import type { Burst, Source } from "./spec.ts";

const NONE = 0;
const LONGEST = pipe(
  Rec.values(SPECS),
  Arr.map(({ life }) => life),
  (lives) => Math.max(...lives),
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
