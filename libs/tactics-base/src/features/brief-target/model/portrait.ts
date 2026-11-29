import { Vector3 } from "three";
import type { Texture } from "three";

import { reachOf, REST, strike, wave } from "#/entities/unit/index.ts";
import type { Pose, Rig, UnitKind } from "#/entities/unit/index.ts";

import type { Angle, Studio } from "./studio.ts";

export type Sitting = Readonly<{
  kind: UnitKind;
  accent: string;
  size: Readonly<{ width: number; height: number }>;
  age: number;
  time: number;
  still: boolean;
}>;

const STAND = {
  yaw: -24,
  pitch: 13,
  centre: 0.8,
  leadCentre: 0.92,
  half: 1.36,
  leadHalf: 1.5,
  wide: 1.22,
  threshold: 0.05,
} as const;
const SALUTE = { from: 0.45, high: -2.6, out: -0.15, rest: -0.1, left: 0.1 } as const;
const BOB = { rate: 1.6, drop: -0.5, beats: 2 } as const;
const GLANCE = { every: 1.4, turns: 3, away: 2, aside: -0.45, front: 0.25 } as const;
const FLAG = { rate: 2.5, beats: 2 } as const;
const EVEN = 0;
const FLAT = 0;

const armOf = ({ kind, age }: Sitting): Pose["armRight"] => {
  if (age >= SALUTE.from) {
    return { swing: reachOf(kind, SALUTE.high), spread: SALUTE.out };
  }
  return { swing: FLAT, spread: SALUTE.rest };
};

const dropOf = ({ time, still }: Sitting): number => {
  if (still || Math.floor(time * BOB.rate) % BOB.beats === EVEN) {
    return FLAT;
  }
  return BOB.drop;
};

const lookOf = ({ time, still }: Sitting): number => {
  if (!still && Math.floor(time / GLANCE.every) % GLANCE.turns === GLANCE.away) {
    return GLANCE.aside;
  }
  return GLANCE.front;
};

const poseOf = (sitting: Sitting): Pose => ({
  ...REST,
  armLeft: { swing: FLAT, spread: SALUTE.left },
  armRight: armOf(sitting),
  look: lookOf(sitting),
  drop: dropOf(sitting),
});

const angleOf = ({ kind, size }: Sitting): Angle => {
  const wide = (STAND.wide * size.height) / size.width;
  if (kind === "lead") {
    return {
      yaw: STAND.yaw,
      pitch: STAND.pitch,
      at: new Vector3(FLAT, STAND.leadCentre, FLAT),
      half: Math.max(STAND.leadHalf, wide),
    };
  }
  return {
    yaw: STAND.yaw,
    pitch: STAND.pitch,
    at: new Vector3(FLAT, STAND.centre, FLAT),
    half: Math.max(STAND.half, wide),
  };
};

export const portrayStanding = (studio: Studio, rig: Rig, sitting: Sitting): Texture => {
  rig.root.rotation.set(FLAT, FLAT, FLAT);
  strike(rig, poseOf(sitting));
  wave(rig, sitting.still || Math.floor(sitting.time * FLAG.rate) % FLAG.beats === EVEN);
  return studio.shoot({
    sitter: rig.root,
    padded: true,
    angle: angleOf(sitting),
    size: sitting.size,
    accent: sitting.accent,
    threshold: STAND.threshold,
  });
};
