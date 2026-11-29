import { Option, Record as Rec, Struct } from "effect";

import type { Bounds } from "#/entities/rig/index.ts";
import type { Knobs } from "#/shared/lib/knobs.ts";
import { Num } from "#/shared/lib/num.ts";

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

export const Restore = { fill, place };
