import { Number as Numeric } from "effect";

import { Branch } from "#/branch.ts";
import { ONE, TAU, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Vec } from "#/vec.ts";

/** @hime5 utsushimi.rig.jig.puru */
const PURU = {
  end: 0.95,
  anticipate: 0.04,
  swell: 0.082,
  shrink: -0.16,
  wideX: 0.22,
  wideY: 0.42,
  decay: 4.2,
  rateX: 4,
  rateX2: 6.9,
  phaseX2: 0.25,
  mixX: 0.78,
  mixX2: 0.22,
  ampX: 0.21,
  rateY: 5,
  phaseY: 0.08,
  rateY2: 8.3,
  phaseY2: 0.65,
  mixY: 0.8,
  mixY2: 0.2,
  ampY: 0.39,
};

/** @hime5 utsushimi.rig.jig.jig */
const JIG = {
  armBelow: 0.4,
  fireAbove: 0.94,
  lateDelay: 0.026,
  lateScale: 0.96,
  shimmerRate: 1.45,
  shimmerPhase: 0.17,
  shimmerAmp: 0.006,
  shimmerRate2: 2.35,
  shimmerPhase2: 0.31,
  shimmerAmp2: 0.003,
  gazeX: 20,
  gazeY: 13,
  gazeGain: 9,
  headGain: 0.004,
  stiffness: 260,
  damping: 13,
  maxX: 9,
  maxY: 7,
  never: -9,
};

const settled = (dt: number, out: Vec): Vec => {
  const bounce = dt - (PURU.anticipate + PURU.swell);
  const decay = Math.exp(-bounce * PURU.decay);
  return out.set(
    decay *
      (Math.cos(TAU * bounce * PURU.rateX) * PURU.mixX +
        Math.sin(TAU * bounce * PURU.rateX2 + PURU.phaseX2) * PURU.mixX2) *
      PURU.ampX,
    decay *
      (Math.cos(TAU * bounce * PURU.rateY + PURU.phaseY) * PURU.mixY +
        Math.sin(TAU * bounce * PURU.rateY2 + PURU.phaseY2) * PURU.mixY2) *
      PURU.ampY,
  );
};

const outside = (dt: number): boolean => !Numeric.between(dt, { minimum: ZERO, maximum: PURU.end });

const puruXY = (dt: number, out: Vec): Vec => {
  if (outside(dt)) {
    return out.set(ZERO, ZERO);
  }
  if (dt < PURU.anticipate) {
    const shrink = -Num.smoother(dt / PURU.anticipate) * -PURU.shrink;
    return out.set(shrink, shrink);
  }
  if (dt < PURU.anticipate + PURU.swell) {
    const eased = Num.smoother((dt - PURU.anticipate) / PURU.swell);
    return out.set(
      Num.lerp(PURU.shrink, PURU.wideX, eased),
      Num.lerp(PURU.shrink, PURU.wideY, eased),
    );
  }
  return settled(dt, out);
};

/** @hime5 utsushimi.jig.jig-input */
export interface JigInput {
  readonly steps: number;
  readonly step: number;
  readonly amount: number;
  readonly follow: number;
  readonly seconds: number;
  readonly idle: boolean;
  readonly kick: number;
  readonly lift: number;
  readonly rest: number;
}

/** @hime5 utsushimi.jig.gaze */
export interface Gaze {
  readonly open: number;
  readonly gazeX: number;
  readonly gazeY: number;
}

/** @hime5 utsushimi.rig.jig.puru-vector */
const puru = new Vec();

export class Jig {
  readonly #late: boolean;
  #jx = ZERO;
  #jy = ZERO;
  #vx = ZERO;
  #vy = ZERO;
  #lastX = ZERO;
  #lastY = ZERO;
  #armed = false;
  #start = JIG.never;
  #px = ZERO;
  #py = ZERO;
  #shimmer = ZERO;

  public constructor(late: boolean) {
    this.#late = late;
  }

  public get jx(): number {
    return this.#jx;
  }

  public get jy(): number {
    return this.#jy;
  }

  public get px(): number {
    return this.#px;
  }

  public get py(): number {
    return this.#py;
  }

  public get shimmer(): number {
    return this.#shimmer;
  }

  public readonly step = (input: JigInput, gaze: Gaze): void => {
    this.#arm(input, gaze.open);
    this.#pulse(input);
    this.#vx +=
      (-(gaze.gazeX - this.#lastX) * JIG.gazeX * JIG.gazeGain - input.kick * JIG.headGain) *
      input.amount;
    this.#vy +=
      (-(gaze.gazeY - this.#lastY) * JIG.gazeY * JIG.gazeGain - input.lift * JIG.headGain) *
      input.amount;
    this.#lastX = gaze.gazeX;
    this.#lastY = gaze.gazeY;
    for (let index = ZERO; index < input.steps; index += ONE) {
      this.#integrate(input.step);
    }
    this.#jx = Num.clamp(this.#jx, -JIG.maxX, JIG.maxX);
    this.#jy = Num.clamp(this.#jy, -JIG.maxY, JIG.maxY);
  };

  readonly #arm = (input: JigInput, open: number): void => {
    const opened = Math.min(open, ONE);
    if (opened < JIG.armBelow * input.rest) {
      this.#armed = true;
      return;
    }
    if (this.#armed && opened >= JIG.fireAbove * input.rest) {
      this.#armed = false;
      this.#start = input.seconds + Branch.pick(this.#late, JIG.lateDelay, ZERO);
    }
  };

  readonly #pulse = (input: JigInput): void => {
    puruXY(input.seconds - this.#start, puru);
    const scale = Branch.pick(this.#late, JIG.lateScale, ONE);
    this.#px += (puru.x * scale - this.#px) * input.follow;
    this.#py += (puru.y * scale - this.#py) * input.follow;
    const lane = Number(this.#late);
    const { seconds } = input;
    this.#shimmer =
      Number(input.idle) *
      (Math.sin(TAU * (seconds * JIG.shimmerRate + lane * JIG.shimmerPhase)) * JIG.shimmerAmp +
        Math.sin(TAU * (seconds * JIG.shimmerRate2 + lane * JIG.shimmerPhase2)) * JIG.shimmerAmp2);
  };

  readonly #integrate = (step: number): void => {
    this.#vx += (-JIG.stiffness * this.#jx - JIG.damping * this.#vx) * step;
    this.#jx += this.#vx * step;
    this.#vy += (-JIG.stiffness * this.#jy - JIG.damping * this.#vy) * step;
    this.#jy += this.#vy * step;
  };
}
