import { Option } from "effect";

import { Branch } from "#/branch.ts";
import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values } from "#/vec.ts";

import { Actor } from "./actor.ts";
import type { Stage } from "./actor.ts";
import { Motions } from "./gestures.ts";
import type { Motion } from "./gestures.ts";
import type { Saccade } from "./saccade.ts";
import { SCRIPT_LENGTH, TIMELINE } from "./script.ts";
import { QUIET } from "./speech.ts";
import type { Speech, Spoken } from "./speech.ts";

/** @hime5 utsushimi.drive-avatar.demo.demo */
const DEMO = {
  millis: 1000,
  frameMax: 0.1,
  accentPitch: 6,
  accentBody: 1.5,
  accentBrow: 0.35,
  envelope: 12,
  envelopePitch: 4,
  envelopeYaw: 0.7,
  envelopeRate: 5.1,
  lean: 0.45,
  look: 1.5,
  saccade: 0.5,
  smile: 0.42,
};

/** @hime5 utsushimi.drive-avatar.demo.wobble */
const WOBBLE = {
  first: 0.61,
  second: 1.37,
  third: 2.9,
  firstWeight: 0.5,
  secondWeight: 0.3,
  thirdWeight: 0.2,
  secondSeed: 2.1,
  thirdSeed: 3.3,
};

/** @hime5 utsushimi.drive-avatar.demo.sways */
const SWAYS = {
  yaw: { big: 1.5, small: 1.2, bigRate: 1, smallRate: 0.23, bigSeed: 1, smallSeed: 5 },
  pitch: { big: 2.4, small: 1.6, bigRate: 1, smallRate: 0.2, bigSeed: 2.7, smallSeed: 9 },
  roll: { big: 1.3, small: 0.8, bigRate: 0.8, smallRate: 0.17, bigSeed: 4.1, smallSeed: 7 },
} as const;

type Sway = (typeof SWAYS)[keyof typeof SWAYS];

const wob = (time: number, seed: number): number =>
  WOBBLE.firstWeight * Math.sin(time * WOBBLE.first + seed) +
  WOBBLE.secondWeight * Math.sin(time * WOBBLE.second + seed * WOBBLE.secondSeed) +
  WOBBLE.thirdWeight * Math.sin(time * WOBBLE.third + seed * WOBBLE.thirdSeed);

const swayOf = (sway: Sway, seconds: number): number =>
  sway.big * wob(seconds * sway.bigRate, sway.bigSeed) +
  sway.small * wob(seconds * sway.smallRate, sway.smallSeed);

/** @hime5 utsushimi.demo.demo-pose */
export interface DemoPose {
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
  readonly bodyX: number;
  readonly bodyY: number;
  readonly gazeX: number;
  readonly gazeY: number;
  readonly eyeR: number;
  readonly eyeL: number;
  readonly smile: number;
  readonly browY: number;
  readonly voice: Option.Option<Option.Option<Spoken>>;
}

/** @hime5 utsushimi.demo.demo-stage */
export interface DemoStage extends Stage {
  readonly saccade: Saccade;
  readonly speaking: boolean;
}

/** @hime5 utsushimi.demo.accented */
interface Accented {
  readonly motion: Motion;
  readonly brow: number;
}

const accented = (motion: Motion, accents: readonly number[]): Accented => {
  let { pitch, bodyY } = motion;
  let brow = ZERO;
  for (const amount of accents) {
    pitch -= DEMO.accentPitch * amount;
    bodyY -= DEMO.accentBody * amount;
    brow += DEMO.accentBrow * amount;
  }
  return { motion: { ...motion, pitch, bodyY }, brow };
};

export class Demo {
  readonly #actor = new Actor();
  #start = Option.none<number>();
  #index = ZERO;
  #last = ZERO;
  #envelope = ZERO;
  #on = false;

  public get on(): boolean {
    return this.#on;
  }

  public get eyes(): { readonly right: number; readonly left: number } {
    return this.#actor.eyes;
  }

  public readonly stop = (): void => {
    this.#on = false;
    this.#start = Option.none();
    this.#actor.rest();
  };

  public readonly restart = (): void => {
    this.#start = Option.none();
  };

  public readonly run = (time: number, stage: DemoStage): DemoPose => {
    const seconds = this.#clock(time / DEMO.millis);
    this.#on = true;
    this.#fire(seconds, stage);
    const dt = this.#tick(seconds);
    const head = this.#actor.headAt(seconds);
    const speech = Branch.pick(stage.speaking, this.#actor.speechAt(seconds), QUIET);
    const { motion, brow } = this.#motionOf(seconds, { dt, speech, head: head.motion });
    stage.saccade.look(time);
    return this.#poseOf(motion, { at: head.at, brow, voice: speech.voice, saccade: stage.saccade });
  };

  readonly #tick = (seconds: number): number => {
    const dt = Num.clamp(seconds - this.#last, ZERO, DEMO.frameMax);
    this.#last = seconds;
    this.#actor.ease(dt);
    return dt;
  };

  readonly #clock = (seconds: number): number => {
    const start = Option.getOrElse(this.#start, () => this.#reset(seconds));
    if (seconds - start >= SCRIPT_LENGTH) {
      this.#reset(seconds);
      return ZERO;
    }
    return seconds - start;
  };

  readonly #reset = (seconds: number): number => {
    this.#start = Option.some(seconds);
    this.#index = ZERO;
    this.#last = ZERO;
    this.#envelope = ZERO;
    this.#actor.reset();
    return seconds;
  };

  readonly #fire = (seconds: number, stage: Stage): void => {
    let next = Option.fromNullishOr(TIMELINE[this.#index]);
    while (Option.isSome(next) && next.value.time <= seconds) {
      this.#actor.fire(next.value, stage);
      this.#index += ONE;
      next = Option.fromNullishOr(TIMELINE[this.#index]);
    }
  };

  readonly #motionOf = (
    seconds: number,
    at: { readonly dt: number; readonly speech: Speech; readonly head: Motion },
  ): Accented => {
    const swayed: Motion = {
      ...at.head,
      yaw: at.head.yaw + swayOf(SWAYS.yaw, seconds),
      pitch: at.head.pitch + swayOf(SWAYS.pitch, seconds),
      roll: at.head.roll + swayOf(SWAYS.roll, seconds),
    };
    const { motion, brow } = accented(swayed, at.speech.accents);
    this.#envelope +=
      (at.speech.envelope - this.#envelope) * (ONE - Math.exp(-at.dt * DEMO.envelope));
    const spoken: Motion = {
      ...motion,
      pitch: motion.pitch - DEMO.envelopePitch * this.#envelope,
      yaw: motion.yaw + DEMO.envelopeYaw * this.#envelope * Math.sin(seconds * DEMO.envelopeRate),
    };
    return { motion: Motions.add(spoken, this.#actor.gesturesAt(seconds)), brow };
  };

  readonly #poseOf = (
    motion: Motion,
    at: {
      readonly at: readonly [number, number];
      readonly brow: number;
      readonly voice: Option.Option<Option.Option<Spoken>>;
      readonly saccade: Saccade;
    },
  ): DemoPose => {
    const { look } = this.#actor;
    const [headX, headY] = at.at;
    return {
      yaw: motion.yaw,
      pitch: motion.pitch,
      roll: motion.roll,
      bodyX: Num.clamp(headX * DEMO.lean + this.#actor.lean, -ONE, ONE),
      bodyY: motion.bodyY,
      gazeX: Num.clamp(
        (Values.at(look, ZERO) - headX) * DEMO.look + at.saccade.x * DEMO.saccade + motion.gazeX,
        -ONE,
        ONE,
      ),
      gazeY: Num.clamp(
        -(Values.at(look, ONE) - headY) * DEMO.look + at.saccade.y * DEMO.saccade + motion.gazeY,
        -ONE,
        ONE,
      ),
      eyeR: this.#actor.eyes.right,
      eyeL: this.#actor.eyes.left,
      smile: this.#actor.smile * DEMO.smile,
      browY: at.brow,
      voice: at.voice,
    };
  };
}

/** @hime5 utsushimi.drive-avatar.demo.wobble-functions */
export const Wobble = { wob };
