import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import type { Object3D } from "three";

import { DETAIL_LAYER } from "#/layers.ts";
import { partOf } from "#/mesh.ts";
import type { Paints } from "#/paints.ts";
import robots from "#/unit/robots.json";

export type UnitKind = keyof typeof robots;

/** @hime5 tactics-base.rig.rig */
export type Rig = Readonly<{
  kind: UnitKind;
  root: Group;
  body: Group;
  armLeft: Group;
  armRight: Group;
  head: Group;
  flame: Object3D;
  flagRaised: Object3D;
  flagFolded: Object3D;
}>;

/** @hime5 tactics-base.rig.voxel */
export const VOXEL = 0.105;

/** @hime5 tactics-base.rig.joint */
const JOINT = { shoulder: 4.3, chest: 10, neck: 10.9, middle: 0 } as const;

/** @hime5 tactics-base.rig.hit */
const HIT = { width: 1.15, height: 1.9, half: 2 } as const;

/** @hime5 tactics-base.rig.hit-shape */
const hitShape = new BoxGeometry(HIT.width, HIT.height, HIT.width).translate(
  JOINT.middle,
  HIT.height / HIT.half,
  JOINT.middle,
);

/** @hime5 tactics-base.rig.hit-paint */
const hitPaint = new MeshBasicMaterial();

const jointAt = (x: number, y: number, ...parts: readonly Object3D[]): Group => {
  const joint = new Group();
  joint.position.set(x * VOXEL, y * VOXEL, JOINT.middle);
  joint.add(...parts);
  return joint;
};

const glowing = (part: Object3D): Object3D => {
  part.castShadow = false;
  part.receiveShadow = false;
  return part;
};

const flameOf = (kind: UnitKind, paints: Paints): Object3D => {
  const flame = glowing(partOf(robots[kind].parts.flame, paints.flame));
  flame.visible = false;
  flame.layers.set(DETAIL_LAYER);
  return flame;
};

const bodyOf = (rig: Omit<Rig, "body" | "root">, torso: Object3D): Group => {
  const body = new Group();
  body.add(torso, rig.armLeft, rig.armRight, rig.head, rig.flame, rig.flagRaised, rig.flagFolded);
  return body;
};

export const createRig = (kind: UnitKind, paints: Paints): Rig => {
  const { parts } = robots[kind];
  const limbs = {
    kind,
    armLeft: jointAt(JOINT.shoulder, JOINT.chest, partOf(parts.armLeft, paints.toon)),
    armRight: jointAt(-JOINT.shoulder, JOINT.chest, partOf(parts.armRight, paints.toon)),
    head: jointAt(
      JOINT.middle,
      JOINT.neck,
      partOf(parts.head, paints.toon),
      glowing(partOf(parts.visor, paints.glow)),
    ),
    flame: flameOf(kind, paints),
    flagRaised: partOf(parts.flagA, paints.toon),
    flagFolded: partOf(parts.flagB, paints.toon),
  };
  limbs.flagFolded.visible = false;
  const body = bodyOf(limbs, partOf(parts.torso, paints.toon));
  const root = new Group();
  root.add(
    partOf(parts.legLeft, paints.toon),
    partOf(parts.legRight, paints.toon),
    partOf(parts.hip, paints.toon),
    body,
  );
  return { ...limbs, body, root };
};

export const hitBoxOf = (name: string): Mesh => {
  const hit = new Mesh(hitShape, hitPaint);
  hit.visible = false;
  hit.name = name;
  return hit;
};

export const labelOf = (kind: UnitKind): string => robots[kind].label;

export const accentOf = (kind: UnitKind): string => robots[kind].accent;

export const isUnitKind = (name: string): name is UnitKind => name in robots;
