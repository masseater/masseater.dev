import { Vector3 } from "three";
import type { Texture } from "three";

import type { Paints } from "#/paints.ts";
import { createRig, reachOf, REST, strike, VOXEL, wave } from "#/unit/index.ts";
import type { Pose, Rig, UnitKind } from "#/unit/index.ts";

import type { Angle, Studio } from "./studio.ts";

/** @hime5 tactics-base.portrait.sitting */
export type Sitting = Readonly<{
  kind: UnitKind;
  accent: string;
  size: Readonly<{ width: number; height: number }>;
  age: number;
  time: number;
  still: boolean;
}>;

/** @hime5 tactics-base.portrait.stand */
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

/** @hime5 tactics-base.portrait.salute */
const SALUTE = { from: 0.45, high: -2.6, out: -0.15, rest: -0.1, left: 0.1 } as const;

/** @hime5 tactics-base.portrait.bob */
const BOB = { rate: 1.6, drop: -0.5, beats: 2 } as const;

/** @hime5 tactics-base.portrait.glance */
const GLANCE = { every: 1.4, turns: 3, away: 2, aside: -0.45, front: 0.25 } as const;

/** @hime5 tactics-base.portrait.flag */
const FLAG = { rate: 2.5, beats: 2 } as const;

/** @hime5 tactics-base.portrait.even */
const EVEN = 0;

/** @hime5 tactics-base.portrait.flat */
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

/** @hime5 tactics-base.portrait.flight */
export type Flight = Readonly<{
  kind: UnitKind;
  accent: string;
  size: Readonly<{ width: number; height: number }>;
  tick: number;
}>;

/** @hime5 tactics-base.portrait.portraits */
export type Portraits = Readonly<{
  standing: (sitting: Sitting) => Texture;
  flying: (flight: Flight) => Texture;
}>;

/** @hime5 tactics-base.portrait.fly */
const FLY = {
  yaw: -62,
  pitch: -12,
  centre: 6.5,
  ahead: 5.5,
  half: 10.5,
  wide: 13,
  lean: 0.8,
  swing: 0.9,
  spread: 0.3,
  nod: -0.6,
  burst: 1.7,
  steady: 1,
  beats: 2,
} as const;

const flameOf = (tick: number): number => {
  if (tick % FLY.beats === EVEN) {
    return FLY.steady;
  }
  return FLY.burst;
};

const flightPose = (tick: number): Pose => ({
  ...REST,
  armLeft: { swing: FLY.swing, spread: FLY.spread },
  armRight: { swing: FLY.swing, spread: -FLY.spread },
  nod: FLY.nod,
  flame: flameOf(tick),
});

const flightAngle = ({ width, height }: Flight["size"]): Angle => ({
  yaw: FLY.yaw,
  pitch: FLY.pitch,
  at: new Vector3(FLAT, FLY.centre * VOXEL, FLY.ahead * VOXEL),
  half: Math.max(FLY.half * VOXEL, (FLY.wide * VOXEL * height) / width),
});

const stand = (studio: Studio, rig: Rig, sitting: Sitting): Texture => {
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

const fly = (studio: Studio, rig: Rig, flight: Flight): Texture => {
  rig.root.rotation.set(FLY.lean, FLAT, FLAT);
  strike(rig, flightPose(flight.tick));
  return studio.shoot({
    sitter: rig.root,
    padded: false,
    angle: flightAngle(flight.size),
    size: flight.size,
    accent: flight.accent,
    threshold: STAND.threshold,
  });
};

export const createPortraits = (studio: Studio, paints: Paints): Portraits => {
  const rigs = new Map<UnitKind, Rig>();
  const rigOf = (kind: UnitKind): Rig =>
    rigs.getOrInsertComputed(kind, () => createRig(kind, paints));
  return {
    standing: (sitting) => stand(studio, rigOf(sitting.kind), sitting),
    flying: (flight) => fly(studio, rigOf(flight.kind), flight),
  };
};
