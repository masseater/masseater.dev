import { Option } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";

import type { Stage } from "./actor.ts";
import { Camera } from "./camera.ts";
import type { FaceReading } from "./camera.ts";
import { Demo, Wobble } from "./demo.ts";
import type { DemoPose } from "./demo.ts";
import type { ParamState } from "./params.ts";
import { Preview } from "./preview.ts";
import { Saccade } from "./saccade.ts";
import type { Spoken } from "./speech.ts";

/** @hime5 utsushimi.performer.mouse */
const MOUSE = {
  millis: 1000,
  yaw: 28,
  pitch: 20,
  roll: -7,
  body: 0.5,
  gaze: 0.8,
  yawBig: 1.5,
  yawSmall: 1,
  pitchBig: 1.1,
  pitchSmall: 0.7,
  rollBig: 1.3,
  rollSmall: 0.8,
  smallYawRate: 0.23,
  smallPitchRate: 0.2,
  bigRollRate: 0.8,
  smallRollRate: 0.17,
  yawSeed: 1,
  smallYawSeed: 5,
  pitchSeed: 2.7,
  smallPitchSeed: 9,
  rollSeed: 4.1,
  smallRollSeed: 7,
};

const { wob } = Wobble;

/** @hime5 utsushimi.performer.camera-param */
export const CAMERA_PARAM = {
  yaw: "yaw",
  pitch: "pitch",
  roll: "roll",
  bodyX: "bodyX",
  eyeR: "eyeR",
  eyeL: "eyeL",
  eyeSmile: "eyeSmile",
  gazeX: "gazeX",
  gazeY: "gazeY",
  browY: "browY",
  browAngle: "browAngle",
  mouthForm: "mouthForm",
  mouthWidth: "mouthWidth",
} as const;

const CAMERA_PARAMS = [
  CAMERA_PARAM.yaw,
  CAMERA_PARAM.pitch,
  CAMERA_PARAM.roll,
  CAMERA_PARAM.bodyX,
  CAMERA_PARAM.eyeR,
  CAMERA_PARAM.eyeL,
  CAMERA_PARAM.eyeSmile,
  CAMERA_PARAM.gazeX,
  CAMERA_PARAM.gazeY,
  CAMERA_PARAM.browY,
  CAMERA_PARAM.browAngle,
  CAMERA_PARAM.mouthForm,
  CAMERA_PARAM.mouthWidth,
] as const;

/** @hime5 utsushimi.performer.open-eyes */
const OPEN_EYES = { right: ONE, left: ONE };

export class Performer {
  readonly #params: ParamState;
  readonly #saccade: Saccade;
  readonly #demo: Demo;
  readonly #preview = new Preview();
  #mouseX = ZERO;
  #mouseY = ZERO;
  #bodyAct = ZERO;

  public constructor(parts: { readonly params: ParamState; readonly draw: () => number }) {
    this.#params = parts.params;
    this.#saccade = new Saccade(parts.draw);
    this.#demo = new Demo();
  }

  public get bodyAct(): number {
    return this.#bodyAct;
  }

  public get performing(): boolean {
    return this.#demo.on;
  }

  public readonly eyes = (demo: boolean): { readonly right: number; readonly left: number } => {
    if (demo) {
      return this.#demo.eyes;
    }
    return OPEN_EYES;
  };

  public readonly pointAt = (x: number, y: number): void => {
    this.#mouseX = x;
    this.#mouseY = y;
  };

  public readonly restart = (): void => {
    this.#demo.restart();
  };

  public readonly stop = (): void => {
    this.#demo.stop();
    this.#bodyAct = ZERO;
    this.#params.rest("mouthForm");
    this.#params.rest("browY");
    this.#params.rest("browAngle");
  };

  public readonly preview = (seconds: number): void => {
    this.#preview.begin(seconds);
  };

  public readonly follow = (time: number): void => {
    this.#saccade.look(time);
    const seconds = time / MOUSE.millis;
    const x = this.#mouseX;
    const y = this.#mouseY;
    this.#params.aim(
      "yaw",
      x * MOUSE.yaw +
        MOUSE.yawBig * wob(seconds, MOUSE.yawSeed) +
        MOUSE.yawSmall * wob(seconds * MOUSE.smallYawRate, MOUSE.smallYawSeed),
    );
    this.#params.aim(
      "pitch",
      -y * MOUSE.pitch +
        MOUSE.pitchBig * wob(seconds, MOUSE.pitchSeed) +
        MOUSE.pitchSmall * wob(seconds * MOUSE.smallPitchRate, MOUSE.smallPitchSeed),
    );
    this.#params.aim(
      "roll",
      x * MOUSE.roll +
        MOUSE.rollBig * wob(seconds * MOUSE.bigRollRate, MOUSE.rollSeed) +
        MOUSE.rollSmall * wob(seconds * MOUSE.smallRollRate, MOUSE.smallRollSeed),
    );
    this.#params.aim("bodyX", x * MOUSE.body);
    this.#params.aim("gazeX", Num.clamp(x * MOUSE.gaze + this.#saccade.x, -ONE, ONE));
    this.#params.aim("gazeY", Num.clamp(y * MOUSE.gaze + this.#saccade.y, -ONE, ONE));
  };

  public readonly bend = (time: number): void => {
    this.#preview.bend(this.#params, time / MOUSE.millis);
  };

  public readonly perform = (
    time: number,
    stage: Stage & { readonly speaking: boolean },
  ): Option.Option<Option.Option<Spoken>> => {
    const pose = this.#demo.run(time, { ...stage, saccade: this.#saccade });
    this.#turn(pose);
    this.#bodyAct = pose.bodyY;
    this.#params.aim("gazeX", pose.gazeX);
    this.#params.aim("gazeY", pose.gazeY);
    this.#params.aim(
      "mouthForm",
      Num.clamp(this.#params.defaults.mouthForm + pose.smile, -ONE, ONE),
    );
    this.#params.aim("browY", pose.browY);
    return pose.voice;
  };

  public readonly track = (
    reading: FaceReading,
    at: { readonly mirror: boolean; readonly micOn: boolean },
  ): void => {
    const targets = Camera.targetsOf(reading, at);
    for (const key of CAMERA_PARAMS) {
      this.#params.aim(key, targets[key]);
    }
    if (Option.isSome(targets.mouthOpen)) {
      this.#params.aim("mouthOpen", targets.mouthOpen.value);
    }
  };

  readonly #turn = (pose: DemoPose): void => {
    this.#params.place("yaw", pose.yaw);
    this.#params.place("pitch", pose.pitch);
    this.#params.place("roll", pose.roll);
    this.#params.aim("bodyX", pose.bodyX);
  };
}
