import { ONE, TAU, TWO, ZERO } from "#/consts.ts";
import type { ExValues } from "#/drive-avatar/index.ts";
import { Num } from "#/num.ts";
import type { Final, Params, Tune } from "#/rig/index.ts";

/** @hime5 utsushimi.face.face */
const FACE = {
  lookDown: 0.05,
  pitch: 25,
  downSpan: 31,
  shutLink: -0.2,
  wideLink: 1.6,
  bounceGain: 0.5,
  bounceRate: 4.6,
  bounceSoft: 0.42,
  bounceFirm: 0.28,
  substep: 0.008,
  tiny: 1e-5,
  upLink: 0.22,
  downLink: 0.1,
  browMax: 1.2,
  micOpen: 0.3,
};

/** @hime5 utsushimi.face.face-input */
export interface FaceInput {
  readonly ex: Readonly<ExValues>;
  readonly tune: Tune;
  readonly micOn: boolean;
  readonly dt: number;
}

const dampingOf = (bounce: number): number => {
  if (bounce <= ONE) {
    return Num.lerp(ONE, FACE.bounceSoft, bounce);
  }
  return Num.lerp(FACE.bounceSoft, FACE.bounceFirm, bounce - ONE);
};

export class FaceState {
  readonly #face: Final;
  #eyeRest = ONE;
  #browOn = false;
  #browX = ZERO;
  #browV = ZERO;

  public constructor(current: Readonly<Params>) {
    this.#face = { ...current, mouthFormBase: ZERO };
  }

  public get face(): Readonly<Final> {
    return this.#face;
  }

  public get eyeRest(): number {
    return this.#eyeRest;
  }

  public readonly compute = (current: Readonly<Params>, input: FaceInput): void => {
    Object.assign(this.#face, current);
    this.#eyes(current, input);
    this.#brows(current, input);
    this.#rest(input);
  };

  readonly #eyes = (current: Readonly<Params>, input: FaceInput): void => {
    const face = this.#face;
    const { ex, tune } = input;
    const lookDown =
      ONE -
      FACE.lookDown *
        Num.clamp(((-current.pitch / FACE.pitch) * tune.downMax) / FACE.downSpan, ZERO, ONE);
    face.eyeR *= ex.eyeMul * ex.eyeMulR * lookDown;
    face.eyeL *= ex.eyeMul * ex.eyeMulL * lookDown;
    this.#eyeRest = ex.eyeMul * lookDown;
    face.eyeSmile = Num.clamp(face.eyeSmile + ex.eyeSmile, ZERO, ONE);
  };

  readonly #brows = (current: Readonly<Params>, input: FaceInput): void => {
    const face = this.#face;
    const { ex } = input;
    const browLink = this.#browLink(current, input);
    face.browY = Num.clamp(face.browY + ex.browY + browLink, -FACE.browMax, FACE.browMax);
    face.browAngle = Num.clamp(face.browAngle + ex.browAngle, -FACE.browMax, FACE.browMax);
    face.browShow = Num.clamp(face.browShow + ex.browShow, ZERO, ONE);
  };

  readonly #browLink = (current: Readonly<Params>, input: FaceInput): number => {
    const face = this.#face;
    const open = (current.eyeR + current.eyeL) / TWO;
    const target =
      FACE.shutLink * Num.clamp(ONE - open, ZERO, ONE) + FACE.wideLink * Math.max(open - ONE, ZERO);
    const link = this.#bounce(target, input);
    return (
      input.tune.link *
      (FACE.upLink * Math.max(-face.gazeY, ZERO) -
        FACE.downLink * Math.max(face.gazeY, ZERO) +
        link)
    );
  };

  readonly #bounce = (target: number, input: FaceInput): number => {
    const bounce = input.tune.browBounce;
    if (bounce <= ZERO) {
      this.#browOn = false;
      return target;
    }
    const goal = target * (ONE + FACE.bounceGain * Math.min(bounce, ONE));
    this.#begin(goal);
    if (input.dt > FACE.tiny) {
      this.#settle(goal, input.dt, dampingOf(bounce));
    }
    return this.#browX;
  };

  readonly #begin = (goal: number): void => {
    if (this.#browOn) {
      return;
    }
    this.#browOn = true;
    this.#browX = goal;
    this.#browV = ZERO;
  };

  readonly #settle = (goal: number, dt: number, damping: number): void => {
    const omega = TAU * FACE.bounceRate;
    const steps = Math.max(ONE, Math.ceil(dt / FACE.substep));
    const step = dt / steps;
    for (let index = ZERO; index < steps; index += ONE) {
      this.#browV +=
        (omega * omega * (goal - this.#browX) - TWO * damping * omega * this.#browV) * step;
      this.#browX += this.#browV * step;
    }
  };

  readonly #rest = (input: FaceInput): void => {
    const face = this.#face;
    const { ex } = input;
    face.eyeTilt = Num.clamp(face.eyeTilt + ex.eyeTilt, -ONE, ONE);
    face.eyeJito = Num.clamp(face.eyeJito + ex.eyeJito, ZERO, ONE);
    face.eyeShut = Num.clamp(face.eyeShut + ex.eyeShut, ZERO, ONE);
    face.irisSize = Num.clamp(face.irisSize + ex.irisSize, -ONE, ONE);
    face.cheek = Num.clamp(face.cheek + ex.cheek, ZERO, ONE);
    face.browForm = Num.clamp(face.browForm + ex.browForm, -FACE.browMax, FACE.browMax);
    this.#mouth(input);
  };

  readonly #mouth = (input: FaceInput): void => {
    const face = this.#face;
    const { ex } = input;
    const micScale = Number(input.micOn) * FACE.micOpen + Number(!input.micOn) * ONE;
    face.mouthOpen = Num.clamp(face.mouthOpen + ex.mouthOpen * micScale, ZERO, ONE);
    face.mouthFormBase = face.mouthForm;
    face.mouthForm = Num.clamp(face.mouthForm + ex.mouthForm, -FACE.browMax, FACE.browMax);
    face.mouthWidth *= ex.mouthWidth;
    face.mouthWave = Num.clamp(face.mouthWave + ex.mouthWave, ZERO, ONE);
    face.mouthTongue = Num.clamp(face.mouthTongue + ex.mouthTongue, ZERO, ONE);
  };
}
