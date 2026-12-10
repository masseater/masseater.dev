import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";

/** @hime5 utsushimi.spring.spring-kind */
export interface SpringKind {
  readonly stiffness: number;
  readonly damping: number;
  readonly gain: number;
  readonly grav: number;
  readonly depth: number;
  readonly turn: number;
  readonly drag: number;
}

/** @hime5 utsushimi.spring.drive */
export interface Drive {
  readonly dt: number;
  readonly steps: number;
  readonly step: number;
  readonly yawSpeed: number;
  readonly headKick: number;
  readonly headLift: number;
  readonly roll: number;
  readonly time: number;
  readonly idle: boolean;
  readonly sway: number;
  readonly turn: number;
  readonly faceRadius: number;
}

/** @hime5 utsushimi.spring.tuning */
export interface Tuning {
  readonly stiffness: number;
  readonly damping: number;
  readonly gain: number;
  readonly seed: number;
}

/** @hime5 utsushimi.spring.spring */
const SPRING = {
  turnBase: 150,
  smoothing: 14,
  flow: 0.00022,
  flowNorm: 1.5,
  flowMax: 0.16,
  wobble: 0.006,
  wobbleRate: 0.0011,
  kick: 900,
  lift: 1500,
  tipStiffness: 0.55,
  tipFollow: 1.7,
  tipDamping: 0.45,
  clumpTipStiffness: 0.75,
  clumpTipFollow: 1.35,
  clumpTipDamping: 0.55,
  bounceStiffness: 1.3,
  bounceDamping: 0.5,
  phiMax: 0.4,
  tipMax: 0.7,
  bounceMax: 0.09,
};

/** @hime5 utsushimi.spring.spring-shape */
export interface SpringShape {
  readonly phi: number;
  readonly speed: number;
  readonly tip: number;
  readonly tipSpeed: number;
  readonly bounce: number;
}

export class Spring implements SpringShape {
  public readonly kind: SpringKind;
  public readonly clump: boolean;
  #phi = ZERO;
  #speed = ZERO;
  #tip = ZERO;
  #tipSpeed = ZERO;
  #bounce = ZERO;
  #bounceSpeed = ZERO;
  #yawSpeed = ZERO;
  #flow = ZERO;

  public constructor(kind: SpringKind, clump: boolean) {
    this.kind = kind;
    this.clump = clump;
  }

  public get phi(): number {
    return this.#phi;
  }

  public get speed(): number {
    return this.#speed;
  }

  public get tip(): number {
    return this.#tip;
  }

  public get tipSpeed(): number {
    return this.#tipSpeed;
  }

  public get bounce(): number {
    return this.#bounce;
  }

  public readonly step = (drive: Drive, tuning: Tuning): void => {
    const rest = this.#kick(drive, tuning);
    for (let index = ZERO; index < drive.steps; index += ONE) {
      this.#integrate(drive.step, { ...tuning, rest });
    }
    this.#phi = Num.clamp(this.#phi, -SPRING.phiMax, SPRING.phiMax);
    this.#tip = Num.clamp(this.#tip, -SPRING.tipMax, SPRING.tipMax);
    this.#bounce = Num.clamp(this.#bounce, -SPRING.bounceMax, SPRING.bounceMax);
  };

  readonly #kick = (drive: Drive, tuning: Tuning): number => {
    const { kind } = this;
    const yawSpeed =
      drive.yawSpeed * (kind.depth * kind.turn - SPRING.turnBase / drive.faceRadius) * drive.turn;
    const yawKick = yawSpeed - this.#yawSpeed;
    this.#yawSpeed = yawSpeed;
    this.#flow += (yawSpeed - this.#flow) * (ONE - Math.exp(-drive.dt * SPRING.smoothing));
    const flow = Num.clamp(
      (this.#flow * SPRING.flow * kind.drag * drive.sway) / SPRING.flowNorm,
      -SPRING.flowMax,
      SPRING.flowMax,
    );
    const wobble =
      SPRING.wobble * Math.sin(drive.time * SPRING.wobbleRate + tuning.seed) * Number(drive.idle);
    this.#speed -= ((drive.headKick + yawKick) * tuning.gain * drive.sway) / SPRING.kick;
    this.#bounceSpeed -= (drive.headLift * tuning.gain * drive.sway) / SPRING.lift;
    return -drive.roll * kind.grav - flow + wobble;
  };

  readonly #integrate = (
    step: number,
    tuning: { readonly stiffness: number; readonly damping: number; readonly rest: number },
  ): void => {
    const { stiffness, damping, rest } = tuning;
    this.#speed += (-stiffness * (this.#phi - rest) - damping * this.#speed) * step;
    this.#phi += this.#speed * step;
    this.#tipSpeed += this.#tipForce(stiffness, damping) * step;
    this.#tip += this.#tipSpeed * step;
    this.#bounceSpeed +=
      (-stiffness * SPRING.bounceStiffness * this.#bounce -
        damping * SPRING.bounceDamping * this.#bounceSpeed) *
      step;
    this.#bounce += this.#bounceSpeed * step;
  };

  readonly #tipForce = (stiffness: number, damping: number): number => {
    if (this.clump) {
      return (
        -stiffness * SPRING.clumpTipStiffness * (this.#tip - this.#phi * SPRING.clumpTipFollow) -
        damping * SPRING.clumpTipDamping * this.#tipSpeed
      );
    }
    return (
      -stiffness * SPRING.tipStiffness * (this.#tip - this.#phi * SPRING.tipFollow) -
      damping * SPRING.tipDamping * this.#tipSpeed
    );
  };
}
