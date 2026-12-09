import { Array as Arr, Option, pipe } from "effect";

import { ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import type { Knot } from "#/num.ts";

import type { Head } from "./head.ts";
import type { AvatarSpec } from "./spec.ts";
import knotTable from "./surfaces.json" with { type: "json" };

/** @hime5 utsushimi.surfaces.curve */
export type Curve = (y: number) => number;

/** @hime5 utsushimi.surfaces.surface */
export interface Surface {
  readonly radius: Curve;
  readonly center: Curve;
  readonly edge: Curve;
  readonly pitchEdge: Option.Option<Curve>;
  readonly downEdge: Option.Option<Curve>;
  readonly faceDownEdge: Option.Option<Curve>;
  readonly dome: Option.Option<Curve>;
  readonly crown: boolean;
  readonly band: number;
  readonly depth: number;
  readonly bulge: Curve;
}

/** @hime5 utsushimi.rig.surfaces.shells */
export interface Shells {
  readonly bangs: Surface;
  readonly side: Surface;
  readonly cap: Surface;
  readonly back1: Surface;
  readonly back2: Surface;
  readonly bun: Surface;
  readonly clumpFront: Surface;
  readonly clumpBack: Surface;
  readonly hat: Surface;
}

/** @hime5 utsushimi.surfaces.surfaces */
export interface Surfaces {
  readonly skin: Surface;
  readonly shade: Surface;
  readonly shell: Shells;
}

/** @hime5 utsushimi.surfaces.edge-band */
export const EDGE_BAND = 44;

/** @hime5 utsushimi.surfaces.skin */
const SKIN = {
  minRadius: 6,
  edgeDepth: 0.8,
  edgeFrom: 880,
  edgeSpan: 287,
  edgePower: 1.3,
  bulgeBase: 0.17,
  bulgeAmount: 0.1,
  bulgeAt: 960,
  bulgeWidth: 170,
  shadeDepth: 0.85,
};

/** @hime5 utsushimi.surfaces.crown */
const CROWN = { at: 300, span: 262, floor: 0.04, risingFrom: 40, risingTo: 420, bulge: 0.1 };

/** @hime5 utsushimi.surfaces.clump */
const CLUMP = { from: 40, to: 620, bulge: 0.08 };

/** @hime5 utsushimi.surfaces.hat */
const HAT = {
  radius: 960,
  flatDepth: 0.5,
  bulge: 0.05,
  blend: 0.07,
  top: 0.12,
  brim: 1,
  upTop: 0.6,
  upBrim: 0.95,
  yawTop: 0.3,
  yawBrim: 0.78,
  power: 1.8,
  brimAt: 0.75,
};

const scaled = (table: readonly (readonly number[])[], scale: number): readonly Knot[] =>
  pipe(
    table,
    Arr.map((row): Knot => [row[ZERO] ?? ZERO, (row[ONE] ?? ZERO) * scale]),
  );

const constant =
  (value: number): Curve =>
  () =>
    value;

const rowRadius = (head: Head, y: number): number => {
  const rows = head.faceRows;
  const at = Num.clamp(y - head.faceTop, ZERO, rows.length - ONE);
  const index = Math.min(Math.floor(at), rows.length - TWO);
  const radius = Num.lerp(rows[index] ?? ZERO, rows[index + ONE] ?? ZERO, at - index);
  return Math.max(radius - EDGE_BAND, SKIN.minRadius);
};

const skinOf = (head: Head): Surface => {
  const r0 = head.faceRadius;
  return {
    radius: (y) => rowRadius(head, y),
    center: Num.knots(scaled(knotTable.skinCenter, r0)),
    edge: (y) =>
      SKIN.edgeDepth *
      r0 *
      Num.clamp((y - SKIN.edgeFrom) / SKIN.edgeSpan, ZERO, ONE) ** SKIN.edgePower,
    pitchEdge: Option.some(Num.knots(scaled(knotTable.skinPitchEdge, r0))),
    downEdge: Option.some(Num.knots(scaled(knotTable.skinDownEdge, r0))),
    faceDownEdge: Option.some(Num.knots(scaled(knotTable.skinFaceDownEdge, r0))),
    dome: Option.none(),
    crown: true,
    band: EDGE_BAND,
    depth: ONE,
    bulge: (y) =>
      SKIN.bulgeBase +
      SKIN.bulgeAmount * Math.exp(-(((y - SKIN.bulgeAt) / SKIN.bulgeWidth) ** TWO)),
  };
};

const crownRadius =
  (radius: number): Curve =>
  (y) => {
    if (y < CROWN.at) {
      return radius * Math.sqrt(Math.max(CROWN.floor, ONE - ((CROWN.at - y) / CROWN.span) ** TWO));
    }
    return radius;
  };

/** @hime5 utsushimi.surfaces.flat */
const flat = {
  edge: constant(ZERO),
  pitchEdge: Option.none(),
  downEdge: Option.none(),
  faceDownEdge: Option.none(),
  dome: Option.none(),
  crown: false,
  band: ZERO,
};

const shell = (
  head: Head,
  shape: { readonly radius: number; readonly center: number; readonly depth: number },
): Surface => ({
  ...flat,
  radius: crownRadius(shape.radius),
  center: (y) => shape.center * head.faceRadius * Num.sstep(CROWN.risingFrom, CROWN.risingTo, y),
  depth: shape.depth,
  bulge: constant(CROWN.bulge),
});

const clump = (
  head: Head,
  shape: { readonly radius: number; readonly from: number; readonly to: number },
): Surface => ({
  ...flat,
  radius: constant(shape.radius),
  center: (y) =>
    Num.lerp(shape.from, shape.to, Num.sstep(CLUMP.from, CLUMP.to, y)) * head.faceRadius,
  depth: ONE,
  bulge: constant(CLUMP.bulge),
});

/** @hime5 utsushimi.surfaces.hat-box */
export interface HatBox {
  readonly top: number;
  readonly height: number;
}

const domeRatio =
  (box: HatBox): Curve =>
  (y) => {
    const height = Math.max(ONE, box.height * HAT.brimAt);
    return ONE - (ONE - Num.clamp((y - box.top) / height, ZERO, ONE)) ** HAT.power;
  };

const domeHat = (head: Head, box: HatBox): Surface => {
  const ratio = domeRatio(box);
  return {
    ...flat,
    radius: constant(HAT.radius),
    center: (y) => Num.lerp(HAT.yawTop, HAT.yawBrim, ratio(y)) * head.faceRadius,
    dome: Option.some((y) => {
      const at = ratio(y);
      const down = Num.lerp(HAT.top, HAT.brim, at);
      const up = Num.lerp(HAT.upTop, HAT.upBrim, at);
      return Num.lerp(down, up, Num.sstep(-HAT.blend, HAT.blend, head.pose.sinP)) * head.faceRadius;
    }),
    depth: ONE,
    bulge: constant(HAT.bulge),
  };
};

const plainHat = (head: Head): Surface => ({
  ...flat,
  radius: constant(HAT.radius),
  center: constant(HAT.flatDepth * head.faceRadius),
  depth: ONE,
  bulge: constant(HAT.bulge),
});

/** @hime5 utsushimi.surfaces.hat-path */
const HAT_PATH = "頭/帽子";

const hatOf = (head: Head, spec: AvatarSpec): Surface =>
  pipe(
    spec.layers,
    Arr.findFirst((layer) => layer.path === HAT_PATH),
    Option.filter(() => spec.hatDome === true),
    Option.match({
      onNone: () => plainHat(head),
      onSome: (layer) => domeHat(head, { top: layer.top, height: layer.height }),
    }),
  );

/** @hime5 utsushimi.surfaces.shells */
const SHELLS = {
  bangs: { radius: 440, center: 1.1, depth: 1 },
  side: { radius: 508, center: 1.1, depth: 0.2 },
  cap: { radius: 508, center: -0.1, depth: 1 },
  back1: { radius: 508, center: -0.3, depth: 1 },
  back2: { radius: 508, center: -0.5, depth: 1 },
  bun: { radius: 508, center: -0.25, depth: 1 },
};

/** @hime5 utsushimi.surfaces.clumps */
const CLUMPS = {
  front: { radius: 640, from: 0.55, to: 0.9 },
  back: { radius: 680, from: -0.22, to: -0.46 },
};

const makeSurfaces = (head: Head, spec: AvatarSpec): Surfaces => {
  const skin = skinOf(head);
  return {
    skin,
    shade: {
      ...skin,
      pitchEdge: Option.some((y) => SKIN.shadeDepth * skin.center(y)),
      downEdge: Option.none(),
    },
    shell: {
      bangs: shell(head, SHELLS.bangs),
      side: shell(head, SHELLS.side),
      cap: shell(head, SHELLS.cap),
      back1: shell(head, SHELLS.back1),
      back2: shell(head, SHELLS.back2),
      bun: shell(head, SHELLS.bun),
      clumpFront: clump(head, CLUMPS.front),
      clumpBack: clump(head, CLUMPS.back),
      hat: hatOf(head, spec),
    },
  };
};

/** @hime5 utsushimi.surfaces.surface-set */
export const SurfaceSet = { make: makeSurfaces };
