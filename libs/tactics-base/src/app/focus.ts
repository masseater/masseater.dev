import { Option } from "effect";
import { Vector3 } from "three";

import type { Alert } from "#/entities/facility/index.ts";
import type { Glow } from "#/entities/screen/index.ts";
import { quartered } from "#/shared/lib/ease.ts";

import type { Target } from "./cast.ts";

export type Focus =
  | Readonly<{ status: "hovering"; target: Target }>
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "selected"; target: Target; since: number }>;

export type Moment = Readonly<{ age: number; time: number; still: boolean }>;

const SHADE = { fade: 0.2, facility: 0.75, unit: 1, accent: "#e0b84a", none: 0, calm: 1 } as const;
const SETTLED = 9;

const CALM: Glow = {
  dim: SHADE.none,
  center: new Vector3(),
  reach: SHADE.calm,
  age: SHADE.none,
  accent: SHADE.accent,
  rings: false,
  hover: Option.none(),
};

export const momentOf = (focus: Focus, time: number, still: boolean): Moment => {
  if (focus.status !== "selected") {
    return { age: SHADE.none, time, still };
  }
  if (still) {
    return { age: SETTLED, time, still };
  }
  return { age: time - focus.since, time, still };
};

const ringAge = ({ age, still }: Moment): number => {
  if (still) {
    return SHADE.none;
  }
  return age;
};

export const glowOf = (focus: Focus, moment: Moment): Glow => {
  if (focus.status === "idle") {
    return CALM;
  }
  const { at, reach, form, accent } = focus.target;
  if (focus.status === "hovering") {
    return { ...CALM, hover: Option.some({ center: at, reach }) };
  }
  return {
    ...CALM,
    dim: quartered(moment.age / SHADE.fade) * SHADE[form],
    center: at,
    reach,
    age: ringAge(moment),
    accent,
    rings: form === "unit",
  };
};

export const alertOf =
  (focus: Focus) =>
  (id: string): Alert => {
    if (focus.status === "selected" && focus.target.id === id) {
      return "watched";
    }
    return "idle";
  };
