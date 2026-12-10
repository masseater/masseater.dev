import { Option } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Vec } from "#/vec.ts";

import type { Rig } from "./clump.ts";
import { Geometry } from "./geometry.ts";
import { HairPose } from "./hair.ts";
import type { Deform } from "./hair.ts";
import type { FrameSpec } from "./spec.ts";
import { EDGE_BAND } from "./surfaces.ts";

/** @hime5 utsushimi.frame.ear */
const EAR = { tuck: 150, tuckTurn: 0.42, stay: 0.25, stayReach: 80, depth: -0.79 };

/** @hime5 utsushimi.frame.frame-step */
const FRAME_STEP = 12;

/** @hime5 utsushimi.frame.unstamped */
const UNSTAMPED = -1;

/** @hime5 utsushimi.frame.ear-point */
const earPoint = new Vec();

const earX = (
  rig: Rig,
  ear: {
    readonly x: number;
    readonly side: number;
    readonly reach: number;
    readonly drift: number;
  },
): number => {
  const { head } = rig;
  const { sinY } = head.pose;
  if (ear.side * sinY > ZERO) {
    return (
      ear.x + ear.drift - ear.side * EAR.tuck * Num.clamp(Math.abs(sinY) / EAR.tuckTurn, ZERO, ONE)
    );
  }
  return (
    ear.x +
    ear.drift *
      Num.lerp(
        ONE,
        EAR.stay,
        Num.clamp((Math.abs(ear.x - head.centerX) - ear.reach) / EAR.stayReach, ZERO, ONE),
      )
  );
};

export const earDeform =
  (rig: Rig): Deform =>
  (at) => {
    const { head, surfaces } = rig;
    const { pose } = head;
    const side = Num.signOf(at.x - head.centerX);
    const reach = surfaces.skin.radius(at.y) + EDGE_BAND;
    const edge = head.centerX + side * reach;
    Geometry.surfMap(head, surfaces.skin, earPoint.set(edge, at.y));
    const tilt = pose.tilt * (at.y - head.tiltOrigin);
    const drift = earPoint.x - edge - tilt;
    at.set(
      earX(rig, { x: at.x, side, reach, drift }) + tilt,
      Geometry.pitchY(head, at.y, EAR.depth * head.faceRadius * pose.cosY),
    );
    Geometry.headPose(head, at);
  };

/** @hime5 utsushimi.frame.frames */
export interface Frames {
  readonly clumps: ReadonlyMap<string, Deform>;
  readonly hasClumps: boolean;
}

const shellFollower = (rig: Rig, clumps: boolean): Deform => {
  const origin = new Vec();
  if (clumps) {
    return (at) => {
      origin.copy(at);
      Geometry.surfMap(rig.head, rig.surfaces.shell.clumpFront, at);
      HairPose.clumpPose(rig.head, at, origin);
    };
  }
  return (at) => {
    origin.copy(at);
    Geometry.surfMap(rig.head, rig.surfaces.shell.bangs, at);
    HairPose.hairPose(rig.head, at, origin);
  };
};

const followerOf = (
  rig: Rig,
  parts: { readonly spec: FrameSpec; readonly frames: Frames },
): Deform => {
  const { spec, frames } = parts;
  const follow = Option.flatMap(Option.fromNullishOr(spec.follow), (name) =>
    Option.fromNullishOr(frames.clumps.get(name)),
  );
  if (Option.isSome(follow)) {
    return follow.value;
  }
  if (spec.surf === "skin") {
    return (at) => {
      Geometry.surfMap(rig.head, rig.surfaces.skin, at);
      Geometry.headPose(rig.head, at);
    };
  }
  if (spec.surf === "ear") {
    return earDeform(rig);
  }
  return shellFollower(rig, frames.hasClumps);
};

export class Frame {
  readonly #rig: Rig;
  readonly #anchorX: number;
  readonly #anchorY: number;
  readonly #stand: boolean;
  readonly #resolve: () => Deform;
  readonly #origin = new Vec();
  readonly #across = new Vec();
  readonly #down = new Vec();
  #follower = Option.none<Deform>();
  #stamp = UNSTAMPED;
  #jacobian: readonly [number, number, number, number] = [ONE, ZERO, ZERO, ONE];

  public constructor(
    rig: Rig,
    parts: {
      readonly spec: FrameSpec;
      readonly frames: Frames;
      readonly anchor: readonly [number, number];
      readonly stand: boolean;
    },
  ) {
    const [anchorX, anchorY] = Option.getOrElse(
      Option.fromNullishOr(parts.spec.anchor),
      () => parts.anchor,
    );
    this.#rig = rig;
    this.#anchorX = anchorX;
    this.#anchorY = anchorY;
    this.#stand = Option.getOrElse(Option.fromNullishOr(parts.spec.stand), () => parts.stand);
    this.#resolve = (): Deform => followerOf(rig, parts);
  }

  public readonly apply = (at: Vec): void => {
    this.#update();
    const lx = at.x - this.#anchorX;
    const ly = at.y - this.#anchorY;
    const [xx, xy, yx, yy] = this.#jacobian;
    at.set(this.#origin.x + xx * lx + xy * ly, this.#origin.y + yx * lx + yy * ly);
  };

  readonly #update = (): void => {
    if (this.#stamp === this.#rig.clock.frame) {
      return;
    }
    this.#stamp = this.#rig.clock.frame;
    const follower = Option.getOrElse(this.#follower, this.#resolve);
    this.#follower = Option.some(follower);
    follower(this.#origin.set(this.#anchorX, this.#anchorY));
    this.#jacobian = this.#jacobianOf(follower);
  };

  readonly #jacobianOf = (follower: Deform): readonly [number, number, number, number] => {
    if (this.#stand) {
      const { sinR, cosR } = this.#rig.head.pose;
      const angle = Math.atan2(sinR, cosR);
      return [Math.cos(angle), -Math.sin(angle), Math.sin(angle), Math.cos(angle)];
    }
    const origin = this.#origin;
    follower(this.#across.set(this.#anchorX + FRAME_STEP, this.#anchorY));
    follower(this.#down.set(this.#anchorX, this.#anchorY + FRAME_STEP));
    return [
      (this.#across.x - origin.x) / FRAME_STEP,
      (this.#down.x - origin.x) / FRAME_STEP,
      (this.#across.y - origin.y) / FRAME_STEP,
      (this.#down.y - origin.y) / FRAME_STEP,
    ];
  };
}
