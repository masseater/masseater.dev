import type { Portraits } from "#/brief-target/index.ts";
import { specOf } from "#/facility/index.ts";
import type { Reel } from "#/leave-base/index.ts";
import type { Board } from "#/screen/index.ts";

import type { Away, Moment } from "./focus.ts";

/** @hime5 tactics-base.reel.slate */
export type Slate = Readonly<{ board: Board; moment: Moment }>;

/** @hime5 tactics-base.reel.ticks */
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
