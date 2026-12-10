import { Array as Arr, Order, pipe } from "effect";
import { MathUtils, Vector2, Vector3 } from "three";
import type { Object3D, PerspectiveCamera } from "three";

import type { Form } from "#/form.ts";
import type { Fog } from "#/screen/index.ts";

/** @hime5 tactics-base.cut.subject */
export type Subject = Readonly<{
  form: Form;
  at: Vector3;
  height: number;
  width: number;
  self: Object3D;
  yaw: number;
}>;

/** @hime5 tactics-base.cut.location */
export type Location = Readonly<{
  aspect: number;
  heightAt: (x: number, depth: number) => number;
  obstacles: readonly Object3D[];
}>;

/** @hime5 tactics-base.cut.cut */
export type Cut = Readonly<{
  position: Vector3;
  target: Vector3;
  forward: Vector3;
  right: Vector3;
  blockers: readonly Object3D[];
  score: number;
}>;

/** @hime5 tactics-base.cut.shot */
export type Shot = Readonly<{ subject: Subject; cut: Cut }>;

/** @hime5 tactics-base.cut.rig */
type Rig = Readonly<{ target: Vector3; distance: number; side: number; floor: number }>;

/** @hime5 tactics-base.cut.offsets */
const OFFSETS = {
  unit: [
    { by: 0 },
    { by: 35 },
    { by: -35 },
    { by: 70 },
    { by: -70 },
    { by: 110 },
    { by: -110 },
    { by: 180 },
  ],
  facility: [{ by: 28 }, { by: -28 }, { by: 55 }, { by: -55 }, { by: 0 }, { by: 85 }, { by: -85 }],
} as const;

/** @hime5 tactics-base.cut.cost */
const COST = {
  unit: { blocker: 3, turn: 50 },
  facility: { blocker: 0.2, turn: 15 },
  raise: 8,
} as const;

/** @hime5 tactics-base.cut.facility */
const FACILITY = { aim: 0.5, back: 3, fill: 1.2, half: 16, floor: 0.18 } as const;

/** @hime5 tactics-base.cut.unit */
const UNIT = {
  aim: 0.6,
  floor: 0.25,
  wide: { aside: 0.7, back: 2.7, side: -0.9 },
  tall: { aside: 0, back: 3.4, side: -0.5 },
} as const;

/** @hime5 tactics-base.cut.samples */
const SAMPLES = { last: 8, parts: 10, clear: 0.15 } as const;

/** @hime5 tactics-base.cut.lens */
const LENS = { fov: 32, near: 0.2, far: 950 } as const;

/** @hime5 tactics-base.cut.fog */
const FOG = { near: 26, far: 150, strength: 0.8 } as const;

/** @hime5 tactics-base.cut.ahead */
const AHEAD = 0.5;

/** @hime5 tactics-base.cut.pair */
const PAIR = 2;

/** @hime5 tactics-base.cut.whole */
const WHOLE = 1;

/** @hime5 tactics-base.cut.level */
const LEVEL = 0;

/** @hime5 tactics-base.cut.square */
const SQUARE = 1;

const unitRig = ({ at, height }: Subject, right: Vector3, aspect: number): Rig => {
  const target = at.clone().setY(at.y + height * UNIT.aim);
  const floor = at.y + height * UNIT.floor;
  if (aspect > SQUARE) {
    target.addScaledVector(right, height * UNIT.wide.aside);
    return { target, distance: height * UNIT.wide.back, side: height * UNIT.wide.side, floor };
  }
  return { target, distance: height * UNIT.tall.back, side: height * UNIT.tall.side, floor };
};

const facilityRig = ({ at, height, width }: Subject, aspect: number): Rig => {
  const spread = PAIR * Math.tan(MathUtils.degToRad(FACILITY.half)) * aspect;
  return {
    target: at.clone().setY(at.y + height * FACILITY.aim),
    distance: Math.max(height * FACILITY.back, (width * FACILITY.fill) / spread),
    side: LEVEL,
    floor: at.y + height * FACILITY.floor,
  };
};

const rigOf = (subject: Subject, right: Vector3, aspect: number): Rig => {
  if (subject.form === "facility") {
    return facilityRig(subject, aspect);
  }
  return unitRig(subject, right, aspect);
};

const clearanceOf = (from: Vector3, { target, floor }: Rig, location: Location): number =>
  Math.max(
    floor,
    ...pipe(
      Arr.range(LEVEL, SAMPLES.last),
      Arr.map((step) => {
        const along = step / SAMPLES.parts;
        const spot = from.clone().lerp(target, along);
        const ground = location.heightAt(spot.x, spot.z) + SAMPLES.clear;
        return (ground - target.y * along) / (WHOLE - along);
      }),
    ),
  );

const blockersOf = (position: Vector3, forward: Vector3, subject: Subject) => {
  const depthOf = (spot: Vector3): number =>
    (position.x - spot.x) * forward.x + (position.z - spot.z) * forward.z;
  const limit = depthOf(subject.at) - AHEAD;
  return (obstacles: readonly Object3D[]): readonly Object3D[] =>
    pipe(
      obstacles,
      Arr.filter((obstacle) => obstacle !== subject.self && depthOf(obstacle.position) < limit),
    );
};

const viewOf =
  (subject: Subject, location: Location) =>
  ({ by }: Readonly<{ by: number }>): Cut => {
    const turn = MathUtils.degToRad(subject.yaw + by);
    const forward = new Vector3(Math.sin(turn), LEVEL, Math.cos(turn));
    const right = new Vector3(Math.cos(turn), LEVEL, -Math.sin(turn));
    const rig = rigOf(subject, right, location.aspect);
    const position = rig.target
      .clone()
      .addScaledVector(forward, rig.distance)
      .addScaledVector(right, rig.side);
    const height = clearanceOf(position, rig, location);
    const blockers = blockersOf(position, forward, subject)(location.obstacles);
    const cost = COST[subject.form];
    return {
      position: position.setY(height),
      target: rig.target,
      forward,
      right,
      blockers,
      score:
        blockers.length * cost.blocker +
        (height - rig.floor) * COST.raise +
        Math.abs(by) / cost.turn,
    };
  };

export const planCut = (subject: Subject, location: Location): Cut =>
  pipe(
    OFFSETS[subject.form],
    Arr.map(viewOf(subject, location)),
    Arr.min(Order.mapInput(Order.Number, ({ score }: Cut) => score)),
  );

export const aimCut = (camera: PerspectiveCamera, cut: Cut, aspect: number): void => {
  camera.fov = LENS.fov;
  camera.aspect = aspect;
  camera.near = LENS.near;
  camera.far = LENS.far;
  camera.position.copy(cut.position);
  camera.lookAt(cut.target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
};

export const hazeOf = ({ cut, subject }: Shot): Fog => ({
  near: FOG.near,
  far: FOG.far,
  strength: FOG.strength,
  planar: false,
  origin: new Vector2(subject.at.x, subject.at.z),
  heading: new Vector2(-cut.forward.x, -cut.forward.z),
});
