import { Option, Record as Rec, Struct } from "effect";

import type { Knobs } from "#/knobs.ts";
import { Num } from "#/num.ts";
import type { Bounds } from "#/rig/index.ts";

const fill = <Key extends string, Bounded extends Key>(
  knobs: Knobs<Key>,
  bounds: Readonly<Record<Bounded, Bounds>>,
  values: Readonly<Record<string, number>>,
): void => {
  for (const key of Rec.keys(bounds)) {
    const found = Rec.get(values, key);
    if (Option.isSome(found)) {
      const { min, max } = Struct.get<Readonly<Record<Bounded, Bounds>>, Bounded>(key)(bounds);
      knobs.set(key, Num.clamp(found.value, min, max));
    }
  }
};

const place = <Key extends string>(
  knobs: Knobs<Key>,
  values: Readonly<Record<string, number>>,
): void => {
  for (const key of Rec.keys(knobs.values)) {
    const found = Rec.get(values, key);
    if (Option.isSome(found)) {
      knobs.set(key, found.value);
    }
  }
};

/** @hime5 utsushimi.restore.restore */
export const Restore = { fill, place };
