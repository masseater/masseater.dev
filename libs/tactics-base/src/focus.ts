import { Option } from "effect";
import { Vector3 } from "three";

import { quartered } from "#/ease.ts";
import type { Alert } from "#/facility/index.ts";
import { phaseAt } from "#/leave-base/index.ts";
import type { Glow } from "#/screen/index.ts";

import type { Target } from "./cast.ts";

/** @hime5 tactics-base.focus.focus */
export type Focus =
  | Readonly<{ status: "hovering"; target: Target }>
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "leaving"; target: Target; since: number }>
  | Readonly<{ status: "left"; target: Target; since: number }>
  | Readonly<{ status: "opening"; since: number }>
  | Readonly<{ status: "selected"; target: Target; since: number }>
  | Readonly<{ status: "unseen" }>;

export type Away = Extract<Focus, Readonly<{ status: "leaving" | "left" }>>;

/** @hime5 tactics-base.focus.moment */
export type Moment = Readonly<{ age: number; time: number; still: boolean }>;

/** @hime5 tactics-base.focus.shade */
const SHADE = { fade: 0.2, facility: 0.75, unit: 1, accent: "#e0b84a", none: 0, calm: 1 } as const;

/** @hime5 tactics-base.focus.settled */
const SETTLED = 9;

/** @hime5 tactics-base.focus.calm */
const CALM: Glow = {
  dim: SHADE.none,
  center: new Vector3(),
  reach: SHADE.calm,
  age: SHADE.none,
  accent: SHADE.accent,
  rings: false,
  hover: Option.none(),
};

export const isCalm = (focus: Focus): boolean =>
  focus.status === "idle" || focus.status === "hovering";

export const heldBy = (focus: Focus): Option.Option<Target> => {
  if (focus.status === "selected" || focus.status === "leaving" || focus.status === "left") {
    return Option.some(focus.target);
  }
  return Option.none();
};

export const momentOf = (focus: Focus, time: number, still: boolean): Moment => {
  if (focus.status === "idle" || focus.status === "hovering" || focus.status === "unseen") {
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

const isBusy = (focus: Focus, time: number): boolean =>
  focus.status === "leaving" && phaseAt(focus.target.form, time - focus.since) !== "ink";

export const alertOf =
  (focus: Focus, time: number) =>
  (id: string): Alert => {
    const mine = Option.exists(heldBy(focus), (target) => target.id === id);
    if (mine && focus.status === "selected") {
      return "watched";
    }
    if (mine && isBusy(focus, time)) {
      return "busy";
    }
    return "idle";
  };
