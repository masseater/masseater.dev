import { Option } from "effect";

import { ONE, TAU, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";

/** @hime5 utsushimi.gaze.spring-shape */
export interface SpringShape {
  readonly rate: number;
  readonly damping: number;
  readonly lead: number;
}

/** @hime5 utsushimi.gaze.gaze-springs */
export const GAZE_SPRINGS = {
  gazeX: { rate: 6.2, damping: 0.82, lead: 0.2 },
  gazeY: { rate: 5.8, damping: 0.84, lead: 0.16 },
} as const satisfies Readonly<Record<string, SpringShape>>;

/** @hime5 utsushimi.gaze.steps-per-second */
const STEPS_PER_SECOND = 120;

/** @hime5 utsushimi.gaze.substep */
const SUBSTEP = ONE / STEPS_PER_SECOND;

/** @hime5 utsushimi.gaze.gaze */
const GAZE = { limit: 1.2, softest: 0.5 };

/** @hime5 utsushimi.gaze.gaze-step */
export interface GazeStep {
  readonly target: number;
  readonly current: number;
  readonly dt: number;
  readonly bounce: number;
}

/** @hime5 utsushimi.gaze.pull */
interface Pull {
  readonly target: number;
  readonly omega: number;
  readonly damping: number;
  readonly lead: number;
  readonly step: number;
}

const dampingOf = (shape: SpringShape, bounce: number): number => {
  if (bounce <= ONE) {
    return Num.lerp(ONE, shape.damping, bounce);
  }
  return Num.lerp(shape.damping, GAZE.softest, bounce - ONE);
};

export class GazeSpring {
  readonly #shape: SpringShape;
  #speed = ZERO;
  #last = Option.none<number>();

  public constructor(shape: SpringShape) {
    this.#shape = shape;
  }

  public readonly step = (at: GazeStep): number => {
    const { target, dt, bounce } = at;
    const last = Option.getOrElse(this.#last, () => target);
    const steps = Math.max(ONE, Math.ceil(dt / SUBSTEP));
    const pull: Pull = {
      target,
      omega: TAU * this.#shape.rate,
      damping: dampingOf(this.#shape, bounce),
      lead: this.#shape.lead * Math.min(bounce, ONE) * ((target - last) / dt),
      step: dt / steps,
    };
    let { current } = at;
    for (let index = ZERO; index < steps; index += ONE) {
      current = this.#pull(current, pull);
    }
    this.#last = Option.some(target);
    return Num.clamp(current, -GAZE.limit, GAZE.limit);
  };

  readonly #pull = (current: number, pull: Pull): number => {
    const { omega, damping, step } = pull;
    this.#speed +=
      (omega * omega * (pull.target - current) +
        TWO * damping * omega * (pull.lead - this.#speed)) *
      step;
    return current + this.#speed * step;
  };
}
