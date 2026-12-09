import { Array as Arr, Option, pipe } from "effect";
import { MathUtils, Vector3 } from "three";
import type { Object3D } from "three";

import { aimSun } from "#/daylight/index.ts";
import { aimCut, phaseAt, planCut } from "#/leave-base/index.ts";
import type { Shot, Subject } from "#/leave-base/index.ts";
import { groundAt } from "#/terrain/index.ts";
import type { Framing } from "#/view/index.ts";

import type { Target } from "./cast.ts";
import type { Focus } from "./focus.ts";
import type { Set } from "./set.ts";

/** @hime5 tactics-base.cutaway.angle */
export type Angle = Readonly<{ focus: Focus; age: number; aspect: number; framing: Framing }>;

/** @hime5 tactics-base.cutaway.plan */
type Plan = Shot & Readonly<{ focus: Focus }>;

/** @hime5 tactics-base.cutaway.key */
const KEY = { ahead: 4, aside: -3, above: 3.5, level: 0.2 } as const;

/** @hime5 tactics-base.cutaway.off */
const OFF = 0;

/** @hime5 tactics-base.cutaway.one */
const ONE = 1;

const yawOf = (target: Target, framing: Framing): number => {
  if (target.form === "facility") {
    return MathUtils.radToDeg(target.root.rotation.y);
  }
  return framing.yaw;
};

const subjectOf = (target: Target, framing: Framing): Subject => ({
  form: target.form,
  at: target.at,
  height: target.body.height,
  width: target.body.width,
  self: target.root,
  yaw: yawOf(target, framing),
});

const obstaclesOf = ({ members, posts, props }: Set["world"]): readonly Object3D[] => [
  ...pipe(
    members,
    Arr.map(({ rig }) => rig.root),
  ),
  ...pipe(
    posts,
    Arr.map(({ plant }) => plant.group),
  ),
  ...props,
];

const light = ({ key, sun }: Set["world"]["lights"], { subject, cut }: Shot): void => {
  const sunward = new Vector3(
    sun.position.x - sun.target.position.x,
    OFF,
    sun.position.z - sun.target.position.z,
  ).normalize();
  key.position
    .copy(subject.at)
    .addScaledVector(cut.forward, KEY.ahead)
    .addScaledVector(cut.right, KEY.aside);
  key.position.y += KEY.above;
  key.target.position.copy(subject.at);
  key.target.updateMatrixWorld();
  key.intensity = KEY.level * (ONE - sunward.dot(cut.forward)) * Math.PI;
};

const dress = ({ lights, ground }: Set["world"], shot: Shot): void => {
  for (const blocker of shot.cut.blockers) {
    blocker.visible = false;
  }
  light(lights, shot);
  ground.flatten(true);
};

const strike = ({ lights, ground }: Set["world"], plan: Option.Option<Plan>): void => {
  for (const { cut } of Option.toArray(plan)) {
    for (const blocker of cut.blockers) {
      blocker.visible = true;
    }
    lights.key.intensity = OFF;
    ground.flatten(false);
  }
};

export const createCutaway = (set: Set): ((angle: Angle) => Option.Option<Shot>) => {
  const { world } = set;
  const location = { heightAt: groundAt(world.terrain), obstacles: obstaclesOf(world) };
  let plan: Option.Option<Plan> = Option.none();
  const open = ({ focus, aspect, framing }: Angle, target: Target): Plan => {
    const subject = subjectOf(target, framing);
    const made = { focus, subject, cut: planCut(subject, { ...location, aspect }) };
    strike(world, plan);
    dress(world, made);
    return made;
  };
  const close = (): Option.Option<Shot> => {
    strike(world, plan);
    plan = Option.none();
    return plan;
  };
  const hold = (angle: Angle, target: Target): Plan =>
    pipe(
      plan,
      Option.filter((current) => current.focus === angle.focus),
      Option.getOrElse(() => open(angle, target)),
    );
  return (angle) => {
    const { focus } = angle;
    if (focus.status !== "leaving" || phaseAt(focus.target.form, angle.age) === "ink") {
      return close();
    }
    const shot = hold(angle, focus.target);
    plan = Option.some(shot);
    aimCut(set.camera, shot.cut, angle.aspect);
    aimSun(world.lights, set.mood, { focus: shot.subject.at, zoom: angle.framing.zoom });
    return plan;
  };
};
