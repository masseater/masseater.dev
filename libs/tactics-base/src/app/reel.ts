import { specOf } from "#/entities/facility/index.ts";
import type { Board } from "#/entities/screen/index.ts";
import type { Portraits } from "#/features/brief-target/index.ts";
import type { Reel } from "#/features/leave-base/index.ts";

import type { Away, Moment } from "./focus.ts";

export type Slate = Readonly<{ board: Board; moment: Moment }>;

const TICKS = 10;

export const reelOf = (
  { target }: Away,
  { board, moment }: Slate,
  flying: Portraits["flying"],
): Reel => {
  const { label, name, accent } = target;
  const billing = { label, name, accent, board, age: moment.age, time: moment.time };
  if (target.form === "facility") {
    return { ...billing, form: "facility", wipe: specOf(target.kind).wipe };
  }
  const { kind } = target;
  const tick = Math.floor(moment.time * TICKS);
  return { ...billing, form: "unit", flight: (size) => flying({ kind, accent, size, tick }) };
};
