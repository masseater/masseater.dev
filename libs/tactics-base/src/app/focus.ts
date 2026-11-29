import { Option } from "effect";
import { Vector3 } from "three";

import type { Glow } from "#/entities/screen/index.ts";

import type { Target } from "./cast.ts";

export type Focus =
  | Readonly<{ status: "hovering"; target: Target }>
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "selected"; target: Target; since: number }>;

const SHADE = { dim: 0.45, accent: "#e0b84a", least: 1.6, half: 0.5, none: 0, calm: 1 } as const;

const centreOf = ({ at, height }: Target): Vector3 =>
  new Vector3(at.x, at.y + height * SHADE.half, at.z);

const CALM: Glow = {
  dim: SHADE.none,
  center: new Vector3(),
  reach: SHADE.calm,
  age: SHADE.none,
  accent: SHADE.accent,
  rings: false,
  hover: Option.none(),
};

export const glowOf = (focus: Focus, time: number): Glow => {
  if (focus.status === "idle") {
    return CALM;
  }
  const reach = Math.max(focus.target.height, SHADE.least);
  if (focus.status === "hovering") {
    return { ...CALM, hover: Option.some({ center: centreOf(focus.target), reach }) };
  }
  return {
    ...CALM,
    dim: SHADE.dim,
    center: centreOf(focus.target),
    reach,
    age: time - focus.since,
    accent: focus.target.accent,
    rings: true,
  };
};
