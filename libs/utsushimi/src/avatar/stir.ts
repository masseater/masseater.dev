import { ONE } from "#/consts.ts";
import { EYE_SIDES, stepsOf } from "#/rig/index.ts";
import type { Eye, EyeSide, Hair, Head, Motion, Physics, Tune, UserTaste } from "#/rig/index.ts";

/** @hime5 utsushimi.stir.stir */
const STIR = { swayNorm: 1.5, follow: 38, millis: 1000 };

/** @hime5 utsushimi.stir.stir-parts */
export interface StirParts {
  readonly head: Head;
  readonly hair: Hair;
  readonly physics: Physics;
  readonly eyes: Readonly<Record<EyeSide, Eye>>;
}

/** @hime5 utsushimi.stir.stir-input */
export interface StirInput {
  readonly dt: number;
  readonly time: number;
  readonly idle: boolean;
  readonly tune: Tune;
  readonly user: UserTaste;
  readonly eyeRest: number;
  readonly expression: string;
}

export class Stir {
  readonly #parts: StirParts;

  public constructor(parts: StirParts) {
    this.#parts = parts;
  }

  public readonly step = (input: StirInput): void => {
    const { head, hair, physics } = this.#parts;
    const motion = hair.motion(head, input.dt);
    this.#jiggle(input, motion);
    physics.step(
      {
        dt: input.dt,
        motion,
        time: input.time,
        idle: input.idle,
        expression: input.expression,
        sway: input.user.sway,
      },
      head.body,
    );
    hair.step(
      {
        dt: input.dt,
        ...stepsOf(input.dt),
        ...motion,
        time: input.time,
        idle: input.idle,
        sway: input.tune.sway * input.user.sway,
        turn: input.tune.turn * input.user.sway,
        faceRadius: head.faceRadius,
      },
      input.tune.strand,
    );
  };

  readonly #jiggle = (input: StirInput, motion: Motion): void => {
    const jig = {
      ...stepsOf(input.dt),
      amount: (input.tune.sway * input.user.sway) / STIR.swayNorm,
      follow: ONE - Math.exp(-input.dt * STIR.follow),
      seconds: input.time / STIR.millis,
      idle: input.idle,
      kick: motion.headKick,
      lift: motion.headLift,
      rest: input.eyeRest,
    };
    for (const side of EYE_SIDES) {
      const eye = this.#parts.eyes[side];
      eye.jig.step(jig, eye.state);
    }
  };
}
