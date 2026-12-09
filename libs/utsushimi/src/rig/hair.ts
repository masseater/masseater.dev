import { ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Vec } from "#/vec.ts";

import { Geometry } from "./geometry.ts";
import { HEAD } from "./head.ts";
import type { Head } from "./head.ts";
import type { ClumpSpec, Layer } from "./spec.ts";
import type { SpringShape } from "./spring.ts";
import type { Surface, Surfaces } from "./surfaces.ts";
import type { Hair, SwayKind } from "./sway.ts";

/** @hime5 utsushimi.hair.deform */
export type Deform = (at: Vec) => void;

/** @hime5 utsushimi.hair.clock */
export interface Clock {
  readonly frame: number;
  readonly idle: boolean;
}

/** @hime5 utsushimi.hair.hang */
const HANG = {
  hairFrom: 1050,
  hairTo: 1600,
  hairWeight: 0.8,
  clumpFrom: 1260,
  clumpTo: 1750,
  clumpWeight: 0.7,
};

/** @hime5 utsushimi.hair.clump */
const CLUMP = {
  rows: 24,
  minLength: 40,
  reachRadius: 1.15,
  backStart: 0.08,
  frontStart: 0.2,
  phaseRate: 1.3,
  spanRate: 1.35,
  bangsMax: 0.26,
  sideMax: 0.42,
  backMax: 0.46,
  inMax: 0.09,
  wrapDepth: -0.5,
  wrapRadius: 1.75,
  lag: 0.022,
  lagFluff: 0.5,
  idleWind: 1,
  busyWind: 0.35,
  wind: 0.009,
  windRate: 0.00125,
  windSpread: 2.2,
  tipLag: 1.4,
  tipWind: 1.5,
  lift: 1.3,
  tableMax: 1.3,
  rootPower: 1.55,
  tipWeight: 0.72,
  tipPower: 2.3,
  edge: 1e-3,
  stride: 3,
};

/** @hime5 utsushimi.hair.shadow */
const SHADOW = { phi: 0.7, phiPower: 1.6, tip: 0.5 };

/** @hime5 utsushimi.hair.side-bangs */
const SIDE_BANGS = /前髪[67]|エアインテーク/u;

/** @hime5 utsushimi.hair.body-point */
const BODY_POINT = new Vec();

const hung = (
  head: Head,
  at: Vec,
  parts: { readonly origin: Vec; readonly weight: number },
): void => {
  const { pose } = head;
  const { origin, weight } = parts;
  const angle = Num.lerp(Math.atan2(pose.sinR, pose.cosR), head.body.roll, weight);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const rx = at.x - HEAD.rollX;
  const ry = at.y - HEAD.rollY;
  const body = BODY_POINT.copy(origin);
  Geometry.bodyT(head, body);
  at.set(
    HEAD.rollX + rx * cos - ry * sin + Num.lerp(pose.offsetX, body.x - origin.x, weight),
    HEAD.rollY + rx * sin + ry * cos + Num.lerp(pose.offsetY, body.y - origin.y, weight),
  );
};

const hairPose = (head: Head, at: Vec, origin: Vec): void => {
  hung(head, at, {
    origin,
    weight: Num.sstep(HANG.hairFrom, HANG.hairTo, origin.y) * HANG.hairWeight,
  });
};

const clumpPose = (head: Head, at: Vec, origin: Vec): void => {
  hung(head, at, {
    origin,
    weight: Num.sstep(HANG.clumpFrom, HANG.clumpTo, origin.y) * HANG.clumpWeight,
  });
};

const rigidHair = (head: Head, surface: Surface): Deform => {
  const origin = new Vec();
  return (at) => {
    origin.copy(at);
    Geometry.surfMap(head, surface, at);
    hairPose(head, at, origin);
  };
};

const bangsKind = (name: string): SwayKind => {
  if (SIDE_BANGS.test(name)) {
    return "side";
  }
  return "bangs";
};

const bangsShadow = (
  rig: { readonly head: Head; readonly surfaces: Surfaces; readonly hair: Hair },
  layer: Layer,
): Deform => {
  const { head, surfaces, hair } = rig;
  const kind = bangsKind(layer.name);
  const spring: SpringShape = hair.globals[kind].spring;
  return (at) => {
    const along = Num.clamp((at.y - layer.top) / layer.height, ZERO, ONE);
    const shift =
      layer.height *
      (spring.phi * SHADOW.phi * along ** SHADOW.phiPower +
        spring.tip * SHADOW.tip * along * along * along);
    Geometry.surfMap(head, surfaces.shell.bangs, at.set(at.x + shift, at.y));
    Geometry.headPose(head, at);
  };
};

/** @hime5 utsushimi.hair.axis */
export interface Axis {
  readonly rootX: number;
  readonly rootY: number;
  readonly alongX: number;
  readonly alongY: number;
  readonly length: number;
  readonly span: number;
  readonly step: number;
}

const axisOf = (clump: ClumpSpec): Axis => {
  const [rootX, rootY] = clump.root;
  const dx = clump.tip[ZERO] - rootX;
  const dy = clump.tip[ONE] - rootY;
  const length = Math.max(CLUMP.minLength, Math.hypot(dx, dy));
  const span = length * CLUMP.spanRate;
  return {
    rootX,
    rootY,
    alongX: dx / length,
    alongY: dy / length,
    length,
    span,
    step: span / CLUMP.rows,
  };
};

const maxAngleOf = (group: string): number => {
  if (group === "bangs") {
    return CLUMP.bangsMax;
  }
  if (group === "side") {
    return CLUMP.sideMax;
  }
  return CLUMP.backMax;
};

const inwardOf = (group: string, reach: number): number => {
  if (group !== "side") {
    return ZERO;
  }
  return Num.signOf(reach);
};

/** @hime5 utsushimi.hair.bend */
export interface Bend {
  readonly start: number;
  readonly maxAngle: number;
  readonly inward: number;
}

const angleAt = (
  bend: Bend,
  along: number,
  drive: { readonly phi: number; readonly tip: number; readonly lift: number },
): number => {
  const tt = Num.clamp((along - bend.start) / (ONE - bend.start), ZERO, CLUMP.tableMax);
  const raw =
    drive.phi * tt ** CLUMP.rootPower +
    drive.tip * CLUMP.tipWeight * tt ** CLUMP.tipPower +
    drive.lift * tt * tt;
  const angle = bend.maxAngle * Math.tanh(raw / bend.maxAngle);
  if (bend.inward !== ZERO && angle * bend.inward < ZERO) {
    return -bend.inward * CLUMP.inMax * Math.tanh((-angle * bend.inward) / CLUMP.inMax);
  }
  return angle;
};

class Walk {
  #x = ZERO;
  #y = ZERO;
  #previous = ZERO;

  public readonly next = (angle: number, step: number): readonly [number, number, number] => {
    const middle = (angle + this.#previous) / TWO;
    this.#x += Math.cos(middle) * step;
    this.#y += Math.sin(middle) * step;
    this.#previous = angle;
    return [this.#x, this.#y, angle];
  };
}

const fillTable = (
  table: Float32Array,
  shape: {
    readonly axis: Axis;
    readonly bend: Bend;
    readonly drive: { readonly phi: number; readonly tip: number; readonly lift: number };
  },
): void => {
  const { axis, bend, drive } = shape;
  const state = new Walk();
  table.fill(ZERO, ZERO, CLUMP.stride);
  for (let row = ONE; row <= CLUMP.rows; row += ONE) {
    const angle = angleAt(bend, (row * axis.step) / axis.length, drive);
    table.set(state.next(angle, axis.step), row * CLUMP.stride);
  }
};

/** @hime5 utsushimi.hair.hair-pose */
export const HairPose = { hairPose, clumpPose, rigidHair, bangsShadow };

/** @hime5 utsushimi.hair.clump-shape */
export const ClumpShape = { axisOf, maxAngleOf, inwardOf, fillTable, CLUMP };
