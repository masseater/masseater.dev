import { VOXEL } from "./rig.ts";
import type { Rig, UnitKind } from "./rig.ts";

/** @hime5 tactics-base.pose.limb */
export type Limb = Readonly<{ swing: number; spread: number }>;

/** @hime5 tactics-base.pose.pose */
export type Pose = Readonly<{
  armLeft: Limb;
  armRight: Limb;
  nod: number;
  look: number;
  drop: number;
  flame: number;
}>;

/** @hime5 tactics-base.pose.flame */
const FLAME = { root: 6.6, off: 0, plain: 1 } as const;

/** @hime5 tactics-base.pose.straight */
const STRAIGHT = 0;

/** @hime5 tactics-base.pose.short-reach */
const SHORT_REACH = -1.5;

/** @hime5 tactics-base.pose.at-ease */
const AT_EASE: Limb = { swing: 0, spread: 0 };

/** @hime5 tactics-base.pose.rest */
export const REST: Pose = {
  armLeft: AT_EASE,
  armRight: AT_EASE,
  nod: 0,
  look: 0,
  drop: 0,
  flame: FLAME.off,
};

export const reachOf = (kind: UnitKind, high: number): number => {
  if (kind === "plugin") {
    return SHORT_REACH;
  }
  return high;
};

export const strike = (rig: Rig, pose: Pose): void => {
  const stretch = Math.max(pose.flame, FLAME.plain);
  rig.armLeft.rotation.set(pose.armLeft.swing, STRAIGHT, pose.armLeft.spread);
  rig.armRight.rotation.set(pose.armRight.swing, STRAIGHT, pose.armRight.spread);
  rig.head.rotation.set(pose.nod, pose.look, STRAIGHT);
  rig.body.position.y = pose.drop * VOXEL;
  rig.flame.visible = pose.flame > FLAME.off;
  rig.flame.scale.y = stretch;
  rig.flame.position.y = (FLAME.plain - stretch) * FLAME.root * VOXEL;
};

export const wave = (rig: Rig, raised: boolean): void => {
  rig.flagRaised.visible = raised;
  rig.flagFolded.visible = !raised;
};
