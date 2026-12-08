import { Array as Arr, Option, pipe } from "effect";

import { HALF, ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values } from "#/vec.ts";

import { Group, GROUP_DEFAULTS } from "./group.ts";
import type { Head } from "./head.ts";
import type { AvatarSpec } from "./spec.ts";

/** @hime5 utsushimi.face-groups.depth */
const DEPTH = {
  fit: 0.75,
  brow: 0.94,
  browNarrow: 0.5,
  eyeShift: 0.154,
  nose: 1.25,
  mouth: 0.92,
  mouthRound: 0.75,
};

/** @hime5 utsushimi.face-groups.nose */
const NOSE = { x: 1500, y: 940, lead: 0.1, asym: 1.85, asymWidth: 8 };

/** @hime5 utsushimi.face-groups.mouth */
const MOUTH = { lead: 0.2, leadFit: 0.077, asym: 1 };

const fitOf = (head: Head): Option.Option<readonly [number, number]> => {
  const fit = DEPTH.fit * head.faceRadius;
  return Option.some([fit, fit]);
};

const browGroup = (head: Head, point: readonly [number, number]): Group =>
  new Group(head, {
    ...GROUP_DEFAULTS,
    anchorX: point[ZERO],
    anchorY: point[ONE],
    depth: DEPTH.brow * head.faceRadius,
    narrow: DEPTH.browNarrow,
    eyeShift: DEPTH.eyeShift * head.faceRadius,
  });

const noseAxes = (
  head: Head,
  spec: AvatarSpec,
): { readonly axis: Option.Option<number>; readonly axisRight: Option.Option<number> } => {
  const { noseAxis } = spec;
  if (typeof noseAxis === "number") {
    return { axis: Option.some(noseAxis), axisRight: Option.none() };
  }
  if (Arr.isArray(noseAxis)) {
    return { axis: Option.some(noseAxis[ZERO]), axisRight: Option.some(noseAxis[ONE]) };
  }
  const fallback = pipe(
    spec.layers,
    Arr.findFirst((layer) => layer.path === "頭/顔/鼻"),
    Option.map((layer) => Num.clamp(head.centerX, layer.left, layer.left + layer.width)),
    Option.getOrElse(() => head.centerX),
  );
  return { axis: Option.some(fallback), axisRight: Option.none() };
};

const noseGroup = (head: Head, spec: AvatarSpec): Group =>
  new Group(head, {
    ...GROUP_DEFAULTS,
    ...noseAxes(head, spec),
    anchorX: NOSE.x,
    anchorY: NOSE.y,
    depth: DEPTH.nose * head.faceRadius,
    lead: NOSE.lead,
    asym: NOSE.asym,
    asymWidth: NOSE.asymWidth,
    fit: fitOf(head),
  });

const mouthGroup = (head: Head, spec: AvatarSpec): Group => {
  const { xa, xb, rows } = spec.curves.mouth;
  const halfWidth = (xb - xa) / TWO;
  return new Group(head, {
    ...GROUP_DEFAULTS,
    anchorX: (xa + xb) / TWO,
    anchorY: (Values.at(rows, ZERO) + Values.at(rows, rows.length - ONE)) / TWO,
    depth: DEPTH.mouth * head.faceRadius,
    lead: MOUTH.lead,
    leadFit: Option.some(MOUTH.leadFit),
    asym: MOUTH.asym,
    asymWidth: halfWidth * HALF,
    fit: fitOf(head),
    round: DEPTH.mouthRound * head.faceRadius,
    mouthPitch: halfWidth,
  });
};

/** @hime5 utsushimi.face-groups.face-groups */
export const FaceGroups = { browGroup, noseGroup, mouthGroup };
