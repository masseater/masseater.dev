import { Option } from "effect";
import { Vector3 } from "three";

import type { Alert } from "#/entities/facility/index.ts";
import type { Glow } from "#/entities/screen/index.ts";
import { phaseAt } from "#/features/leave-base/index.ts";
import { quartered } from "#/shared/lib/ease.ts";

import type { Target } from "./cast.ts";

export type Focus =
  | Readonly<{ status: "hovering"; target: Target }>
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "leaving"; target: Target; since: number }>
  | Readonly<{ status: "left"; target: Target; since: number }>
  | Readonly<{ status: "selected"; target: Target; since: number }>;

export type Away = Extract<Focus, Readonly<{ status: "leaving" | "left" }>>;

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

export const heldBy = (focus: Focus): Option.Option<Target> => {
  if (focus.status === "idle" || focus.status === "hovering") {
    return Option.none();
  }
  return Option.some(focus.target);
};

export const momentOf = (focus: Focus, time: number, still: boolean): Moment => {
  if (focus.status === "idle" || focus.status === "hovering") {
    return { age: SHADE.none, time, still };
  }
  if (still && focus.status === "selected") {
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
  if (focus.status === "hovering") {
    const { at, reach } = focus.target;
    return { ...CALM, hover: Option.some({ center: at, reach }) };
  }
  if (focus.status !== "selected") {
    return CALM;
  }
  const { at, reach, form, accent } = focus.target;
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

const alertFor = (
  focus: Away | Extract<Focus, Readonly<{ status: "selected" }>>,
  time: number,
): Alert => {
  if (focus.status === "selected") {
    return "watched";
  }
  if (focus.status === "leaving" && phaseAt(focus.target.form, time - focus.since) !== "ink") {
    return "busy";
  }
  return "idle";
};

export const alertOf =
  (focus: Focus, time: number) =>
  (id: string): Alert => {
    if (focus.status === "idle" || focus.status === "hovering" || focus.target.id !== id) {
      return "idle";
    }
    return alertFor(focus, time);
  };
